import TransferSearch from '#models/transfer_search'
import TransferBooking from '#models/transfer_booking'
import AeronflyProductClient, { AeronflyConfigError } from '#services/aeronfly/product_client'
import { AERONFLY_TRANSFER_PATHS } from '#constants/aeronfly/product_endpoints'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import {
  mapTransferBook,
  mapTransferCancel,
  mapTransferSearch,
} from '#services/transfers/transfer_mapper'
import {
  creditCancelRefund,
  debitBeforeBook,
  handleBookFailure,
  markAwaiting,
  refundHardFailure,
  WalletError,
} from '#services/travel/wallet_flow'
import {
  asRecord,
  isPendingCancelStatus,
  isVendorFailed,
  productCancelAccepted,
} from '#services/travel/payload'
import { asPositiveInt } from '#services/buses/bus_mapper'

const client = new AeronflyProductClient('transfer')
const PRODUCT = 'transfer'
const SOURCE = 'transfer_booking'

export default class TransferService {
  async search(
    userId: number,
    input: {
      countryCode: string
      destinationId: string
      pickupCategory: string
      pickupCode: string
      dropoffCategory: string
      dropoffCode: string
      pickupDate: string
      pickupTime: string
      adults: number
    }
  ) {
    const search = await TransferSearch.create({
      userId,
      clientReferenceId: newClientReferenceId('TRF'),
      countryCode: input.countryCode,
      destinationId: input.destinationId,
      pickupCategory: input.pickupCategory,
      pickupCode: input.pickupCode,
      dropoffCategory: input.dropoffCategory,
      dropoffCode: input.dropoffCode,
      pickupDate: input.pickupDate,
      pickupTime: input.pickupTime,
      adults: input.adults,
      status: 'pending',
    })

    try {
      const response = await client.post(
        AERONFLY_TRANSFER_PATHS.search,
        {
          client_referenceId: search.clientReferenceId,
          country_code: input.countryCode,
          destination_id: Number(input.destinationId),
          pickup_category: input.pickupCategory,
          pickup_code: input.pickupCode,
          dropoff_category: input.dropoffCategory,
          dropoff_code: input.dropoffCode,
          pickup_date: input.pickupDate,
          pickup_time: input.pickupTime,
          adults: input.adults,
          language: 'english',
          currency: 'INR',
        },
        userId
      )
      const mapped = mapTransferSearch(response.body)
      search.traceId = mapped.traceId
      search.resultsJson = mapped.results
      search.vendorPayload = response.body
      search.status = mapped.status === 'SUCCESS' && mapped.traceId ? 'completed' : 'failed'
      search.errorMessage =
        search.status === 'completed' ? null : mapped.message || 'Transfer search failed.'
      await search.save()
    } catch (error) {
      search.status = error instanceof AeronflyConfigError ? 'supplier_unconfigured' : 'failed'
      search.errorMessage = error instanceof Error ? error.message : 'Search failed.'
      await search.save()
    }

    return search
  }

  async checkout(
    userId: number,
    search: TransferSearch,
    input: {
      token: string
      vehicleId: string
      title: string
      fname: string
      lname: string
      mobile: string
      pan?: string
      pickupDescription?: string
      dropoffDescription?: string
    }
  ) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const selected = (
      (search.resultsJson as Array<{
        token: string
        vehicleId: string
        totalPaise: number | null
      }>) ?? []
    ).find((row) => row.token === input.token && row.vehicleId === input.vehicleId)
    if (!selected || selected.totalPaise === null) {
      throw new Error('That transfer fare is not part of this search.')
    }

    const existing = await TransferBooking.findBy('transfer_search_id', search.id)
    if (existing) {
      return existing
    }

    const booking = await TransferBooking.create({
      userId,
      transferSearchId: search.id,
      checkoutReferenceId: newClientReferenceId('TBK'),
      status: TravelBookingStatus.initiated,
      amountPaise: selected.totalPaise,
      traceId: search.traceId,
      token: input.token,
      payloadJson: input,
    })

    try {
      await debitBeforeBook({ product: PRODUCT, booking, userId, paymentSourceType: SOURCE })
    } catch (error) {
      booking.status = TravelBookingStatus.failed
      booking.errorMessage = error instanceof Error ? error.message : 'Wallet debit failed.'
      await booking.save()
      throw error
    }

    try {
      const booked = await client.post(
        AERONFLY_TRANSFER_PATHS.book,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: search.traceId,
          token: Number(input.token),
          vehicle_id: Number(input.vehicleId),
          passengers: [
            {
              title: input.title,
              fname: input.fname,
              lname: input.lname,
              mobile: input.mobile,
              ...(input.pan ? { pan: input.pan } : {}),
            },
          ],
          pickup: { description: input.pickupDescription ?? '' },
          dropoff: { description: input.dropoffDescription ?? '' },
        },
        userId
      )
      const mappedBook = mapTransferBook(booked.body)
      booking.vendorPayload = booked.body
      if (mappedBook.bookingId) {
        booking.vendorBookingId = mappedBook.bookingId
      }
      await booking.save()
      if (isVendorFailed(mappedBook.status) && !booking.vendorBookingId) {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mappedBook.message || 'Transfer book failed.',
        })
        return booking
      }
      if (mappedBook.status !== 'SUCCESS' || !mappedBook.bookingId) {
        await markAwaiting(
          booking,
          new Error(
            mappedBook.message || 'Transfer book result is unknown. Reconcile before retry.'
          )
        )
        return booking
      }

      const confirmed = await client.post(
        AERONFLY_TRANSFER_PATHS.confirmBooking,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: Number(mappedBook.bookingId),
        },
        userId
      )
      const mappedConfirm = mapTransferBook(confirmed.body)
      booking.vendorPayload = confirmed.body
      if (mappedConfirm.bookingId) {
        booking.vendorBookingId = mappedConfirm.bookingId
      }
      await booking.save()
      if (mappedConfirm.status !== 'SUCCESS' || !mappedConfirm.confirmed) {
        await markAwaiting(
          booking,
          new Error(
            mappedConfirm.message || 'Transfer confirm result is unknown. Reconcile before retry.'
          )
        )
        return booking
      }
      booking.status = TravelBookingStatus.confirmed
      booking.errorMessage = null
      await booking.save()
    } catch (error) {
      if (booking.vendorBookingId) {
        await markAwaiting(booking, error)
        return booking
      }
      await handleBookFailure({ product: PRODUCT, booking, paymentSourceType: SOURCE, error })
    }

    return booking
  }

  async reconcile(booking: TransferBooking) {
    if (booking.status !== TravelBookingStatus.awaiting) {
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_TRANSFER_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          ...(booking.vendorBookingId ? { booking_id: Number(booking.vendorBookingId) } : {}),
          ...(booking.traceId ? { trace_id: booking.traceId } : {}),
        },
        booking.userId
      )
      const data = asRecord((fetched.body as { data?: unknown })?.data)
      const details = asRecord(data?.booking_details) ?? data
      const status =
        typeof (fetched.body as { status?: unknown })?.status === 'string'
          ? String((fetched.body as { status?: unknown }).status)
          : ''
      booking.vendorPayload = fetched.body
      if (details?.booking_confirmed === true && details.booking_id) {
        booking.vendorBookingId = String(details.booking_id)
        booking.status = TravelBookingStatus.confirmed
        booking.errorMessage = null
        await booking.save()
        return booking
      }
      if (status === 'FAILED') {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: 'Reconcile proved the transfer booking was not confirmed.',
        })
        return booking
      }
      booking.errorMessage = 'Reconcile could not prove the transfer booking. It stays awaiting.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Reconcile could not prove the transfer booking.'
      await booking.save()
    }
    return booking
  }

  async cancel(booking: TransferBooking, remarks: string) {
    const bookingId = asPositiveInt(booking.vendorBookingId)
    if (booking.status !== TravelBookingStatus.confirmed || bookingId === null) {
      booking.errorMessage = 'Only confirmed transfer bookings can be cancelled.'
      await booking.save()
      return booking
    }
    try {
      const cancelled = await client.post(
        AERONFLY_TRANSFER_PATHS.cancel,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: bookingId,
          remarks,
        },
        booking.userId
      )
      const mapped = mapTransferCancel(cancelled.body)
      booking.cancelPayload = cancelled.body
      if (!productCancelAccepted(mapped)) {
        booking.status = TravelBookingStatus.confirmed
        booking.errorMessage =
          mapped.message || 'Cancel was not accepted. The booking stays confirmed.'
        await booking.save()
        return booking
      }
      booking.cancelRequestId = mapped.requestId
      if (
        mapped.refundPaise !== null &&
        mapped.cancelStatus &&
        !isPendingCancelStatus(mapped.cancelStatus)
      ) {
        await creditCancelRefund({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          confirmedPaise: mapped.refundPaise,
        })
        return booking
      }
      booking.status = TravelBookingStatus.cancelPending
      booking.errorMessage =
        'Cancel was accepted. The wallet debit stays until the vendor confirms a refund amount.'
      await booking.save()
    } catch (error) {
      booking.status = TravelBookingStatus.confirmed
      booking.errorMessage = error instanceof Error ? error.message : 'Cancel result is unknown.'
      await booking.save()
    }
    return booking
  }

  async pollCancel(booking: TransferBooking) {
    if (booking.status !== TravelBookingStatus.cancelPending || !booking.cancelRequestId) {
      booking.errorMessage = 'Cancel status needs the stored request id.'
      await booking.save()
      return booking
    }
    try {
      const polled = await client.post(
        AERONFLY_TRANSFER_PATHS.cancellationStatus,
        {
          client_referenceId: booking.checkoutReferenceId,
          request_id: Number(booking.cancelRequestId) || booking.cancelRequestId,
        },
        booking.userId
      )
      const mapped = mapTransferCancel(polled.body)
      booking.cancelPayload = polled.body
      if (
        mapped.refundPaise !== null &&
        mapped.cancelStatus &&
        !isPendingCancelStatus(mapped.cancelStatus)
      ) {
        await creditCancelRefund({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          confirmedPaise: mapped.refundPaise,
        })
        return booking
      }
      booking.errorMessage = 'The vendor has not confirmed a refund amount. The wallet debit stays.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Cancel status is unknown. Debit stays.'
      await booking.save()
    }
    return booking
  }
}

export { WalletError }
