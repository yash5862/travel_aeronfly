import FlightBooking from '#models/flight_booking'
import AeronflyClient, {
  AeronflyCallError,
  AeronflyConfigError,
} from '#services/aeronfly/aeronfly_client'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'
import { fetchTicketOutcome, mapFetchBookings } from '#services/flights/search_mapper'

const client = new AeronflyClient()

const MISSING_BOOKING_ID =
  'Reconcile cannot prove the ticket because the vendor booking id is missing.'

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

function mergePassengerTickets(passengersJson: unknown, tickets: Array<{ ticket: string | null }>) {
  if (!Array.isArray(passengersJson) || tickets.length === 0) {
    return passengersJson
  }
  return passengersJson.map((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      return row
    }
    const ticket = tickets[index]?.ticket
    return ticket ? { ...(row as Record<string, unknown>), ticket } : row
  })
}

export default class FlightReconcileService {
  async reconcile(booking: FlightBooking) {
    if (booking.status !== FlightBookingStatus.awaiting) {
      return booking
    }

    const vendorBookingId = vendorBookingIdNumber(booking.vendorBookingId)
    if (vendorBookingId === null) {
      booking.errorMessage = MISSING_BOOKING_ID
      await booking.save()
      return booking
    }

    try {
      const fetched = await client.fetchBookings(
        {
          booking_id: vendorBookingId,
          client_referenceId: booking.checkoutReferenceId,
        },
        booking.userId
      )
      const mapped = mapFetchBookings(fetched.body)
      booking.vendorPayload = fetched.body
      const outcome = fetchTicketOutcome(mapped)

      if (outcome === 'issued') {
        booking.pnr = mapped.pnr
        booking.vendorBookingId = mapped.bookingId ?? booking.vendorBookingId
        booking.passengersJson = mergePassengerTickets(booking.passengersJson, mapped.passengers)
        booking.status = FlightBookingStatus.ticketed
        booking.errorMessage = null
        await booking.save()
        return booking
      }

      if (outcome === 'not_issued') {
        await this.failAndRefund(
          booking,
          mapped.message || 'The supplier proved the ticket was not issued.'
        )
        return booking
      }

      booking.errorMessage =
        mapped.message ||
        'Reconcile could not prove the ticket outcome. The booking stays awaiting.'
      await booking.save()
      return booking
    } catch (error) {
      const unknown =
        error instanceof AeronflyCallError &&
        (error.outcome === 'timeout' || error.outcome === 'error' || error.outcome === 'http_error')
      const config = error instanceof AeronflyConfigError
      booking.errorMessage =
        error instanceof Error
          ? error.message
          : 'Reconcile could not prove the ticket outcome. The booking stays awaiting.'
      if (unknown || config || error instanceof Error) {
        booking.status = FlightBookingStatus.awaiting
      }
      await booking.save()
      return booking
    }
  }

  async reconcileAllAwaiting() {
    const bookings = await FlightBooking.query()
      .where('status', FlightBookingStatus.awaiting)
      .orderBy('id', 'asc')
    const summary = { scanned: 0, ticketed: 0, failed: 0, awaiting: 0 }

    for (const booking of bookings) {
      summary.scanned += 1
      const updated = await this.reconcile(booking)
      if (updated.status === FlightBookingStatus.ticketed) {
        summary.ticketed += 1
      } else if (updated.status === FlightBookingStatus.failed) {
        summary.failed += 1
      } else {
        summary.awaiting += 1
      }
    }

    return summary
  }

  private async failAndRefund(booking: FlightBooking, message: string) {
    if (booking.debitTransactionId && booking.userId) {
      try {
        const refund = await WalletLedgerService.credit({
          toUserId: booking.userId,
          amount: booking.amountPaise,
          description: `Flight refund ${booking.checkoutReferenceId}`,
          performedByUserId: booking.userId,
          idempotencyKey: `travel-refund:${booking.checkoutReferenceId}`,
          paymentSourceType: 'flight_booking',
          paymentSourceId: booking.id,
          channel: AccountTransactionChannel.travel,
          type: WalletTransactionType.refund,
        })
        booking.refundTransactionId = refund.id
      } catch (error) {
        booking.status = FlightBookingStatus.awaiting
        booking.errorMessage =
          error instanceof Error
            ? error.message
            : 'The refund could not be posted. The booking stays awaiting.'
        await booking.save()
        return
      }
    }

    booking.status = FlightBookingStatus.failed
    booking.errorMessage = message
    await booking.save()
  }
}
