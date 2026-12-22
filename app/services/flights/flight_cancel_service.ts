import FlightBooking from '#models/flight_booking'
import AeronflyClient, {
  AeronflyCallError,
  AeronflyConfigError,
} from '#services/aeronfly/aeronfly_client'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  cancelAccepted,
  cappedRefundPaise,
  confirmedCancelRefund,
  mapCancelResult,
  mapCancellationCharges,
  mapCancellationStatus,
} from '#services/flights/cancel_mapper'

const client = new AeronflyClient()

const MISSING_BOOKING_ID = 'Cancel cannot start because the vendor booking id is missing.'
const MISSING_REQUEST_ID =
  'Cancel status cannot be polled because the cancel request id is missing.'

function vendorBookingIdNumber(value: string | null): number | null {
  if (!value) {
    return null
  }
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

function isUnknownVendorError(error: unknown) {
  return (
    error instanceof AeronflyCallError &&
    (error.outcome === 'timeout' || error.outcome === 'error' || error.outcome === 'http_error')
  )
}

export default class FlightCancelService {
  async quoteCharges(booking: FlightBooking, actorUserId: number | null) {
    if (booking.status !== FlightBookingStatus.ticketed) {
      booking.errorMessage = 'Only ticketed bookings can request cancellation charges.'
      await booking.save()
      return booking
    }

    const vendorBookingId = vendorBookingIdNumber(booking.vendorBookingId)
    if (vendorBookingId === null) {
      booking.errorMessage = MISSING_BOOKING_ID
      await booking.save()
      return booking
    }

    try {
      const quoted = await client.cancellationCharges(
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: vendorBookingId,
          request_type: 'full_cancellation',
        },
        actorUserId
      )
      const mapped = mapCancellationCharges(quoted.body)
      booking.cancelPayload = quoted.body
      booking.cancellationChargesPaise = mapped.cancellationChargesPaise
      booking.quotedRefundPaise = mapped.quotedRefundPaise
      booking.errorMessage =
        mapped.status && mapped.status !== 'SUCCESS'
          ? mapped.message || 'Cancellation charges could not be quoted.'
          : null
      await booking.save()
      return booking
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Cancellation charges could not be quoted.'
      await booking.save()
      return booking
    }
  }

  async cancel(
    booking: FlightBooking,
    actorUserId: number | null,
    input: { reason: string; remarks: string }
  ) {
    if (booking.status !== FlightBookingStatus.ticketed) {
      booking.errorMessage = 'Only ticketed bookings can be cancelled.'
      await booking.save()
      return booking
    }

    const vendorBookingId = vendorBookingIdNumber(booking.vendorBookingId)
    if (vendorBookingId === null) {
      booking.errorMessage = MISSING_BOOKING_ID
      await booking.save()
      return booking
    }

    try {
      const cancelled = await client.cancel(
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: vendorBookingId,
          request_type: 'full_cancellation',
          reason: input.reason,
          remarks: input.remarks,
        },
        actorUserId
      )
      const mapped = mapCancelResult(cancelled.body)
      booking.cancelPayload = cancelled.body

      if (!cancelAccepted(mapped)) {
        booking.status = FlightBookingStatus.ticketed
        booking.errorMessage =
          mapped.message || 'Cancel was not accepted. The booking stays ticketed.'
        await booking.save()
        return booking
      }

      booking.cancelRequestId = mapped.requestId
      booking.status = FlightBookingStatus.cancelPending
      booking.errorMessage =
        'Cancel was accepted. The wallet debit stays until the vendor confirms a refund amount.'
      await booking.save()
      return booking
    } catch (error) {
      const unknown = isUnknownVendorError(error) || error instanceof AeronflyConfigError
      booking.status = FlightBookingStatus.ticketed
      booking.errorMessage =
        error instanceof Error
          ? error.message
          : 'Cancel result is unknown. The booking stays ticketed.'
      if (unknown || error instanceof Error) {
        booking.status = FlightBookingStatus.ticketed
      }
      await booking.save()
      return booking
    }
  }

  async pollStatus(booking: FlightBooking, actorUserId: number | null) {
    if (booking.status !== FlightBookingStatus.cancelPending) {
      return booking
    }

    if (!booking.cancelRequestId) {
      booking.errorMessage = MISSING_REQUEST_ID
      await booking.save()
      return booking
    }

    try {
      const polled = await client.cancellationStatus(
        {
          request_id: booking.cancelRequestId,
          client_referenceId: booking.checkoutReferenceId,
        },
        actorUserId
      )
      const mapped = mapCancellationStatus(polled.body)
      booking.cancelPayload = polled.body

      if (!confirmedCancelRefund(mapped) || mapped.refundPaise === null) {
        booking.status = FlightBookingStatus.cancelPending
        booking.errorMessage =
          mapped.message || 'The vendor has not confirmed a refund amount. The wallet debit stays.'
        await booking.save()
        return booking
      }

      await this.creditConfirmedRefund(booking, mapped.refundPaise)
      return booking
    } catch (error) {
      booking.status = FlightBookingStatus.cancelPending
      booking.errorMessage =
        error instanceof Error
          ? error.message
          : 'Cancel status is unknown. The booking stays cancel pending.'
      await booking.save()
      return booking
    }
  }

  async pollAllCancelPending() {
    const bookings = await FlightBooking.query()
      .where('status', FlightBookingStatus.cancelPending)
      .orderBy('id', 'asc')
    const summary = { scanned: 0, cancelled: 0, cancelPending: 0 }

    for (const booking of bookings) {
      summary.scanned += 1
      const updated = await this.pollStatus(booking, booking.userId)
      if (updated.status === FlightBookingStatus.cancelled) {
        summary.cancelled += 1
      } else {
        summary.cancelPending += 1
      }
    }

    return summary
  }

  private async creditConfirmedRefund(booking: FlightBooking, confirmedPaise: number) {
    const debitPaise = coerceWalletPaise(booking.amountPaise)
    const creditPaise = cappedRefundPaise(confirmedPaise, debitPaise)
    booking.confirmedRefundPaise = creditPaise

    if (creditPaise > 0 && booking.userId) {
      const refund = await WalletLedgerService.credit({
        toUserId: booking.userId,
        amount: creditPaise,
        description: `Flight cancel refund ${booking.checkoutReferenceId}`,
        performedByUserId: booking.userId,
        idempotencyKey: `travel-cancel-refund:${booking.checkoutReferenceId}`,
        paymentSourceType: 'flight_booking',
        paymentSourceId: booking.id,
        channel: AccountTransactionChannel.travel,
        type: WalletTransactionType.refund,
      })
      booking.refundTransactionId = refund.id
    }

    booking.status = FlightBookingStatus.cancelled
    booking.errorMessage = null
    await booking.save()
  }
}
