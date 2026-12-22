import BusSearch from '#models/bus_search'
import BusBooking from '#models/bus_booking'
import AeronflyProductClient, { AeronflyConfigError } from '#services/aeronfly/product_client'
import { AERONFLY_BUS_PATHS } from '#constants/aeronfly/product_endpoints'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import {
  asPositiveInt,
  mapBusBook,
  mapBusBoarding,
  mapBusCancel,
  mapBusSearch,
  mapBusSeats,
  selectedSeatPaise,
} from '#services/buses/bus_mapper'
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

const client = new AeronflyProductClient('bus')
const PRODUCT = 'bus'
const SOURCE = 'bus_booking'

export default class BusService {
  async search(
    userId: number,
    input: { originId: string; destinationId: string; departureDate: string }
  ) {
    const search = await BusSearch.create({
      userId,
      clientReferenceId: newClientReferenceId('BUS'),
      originId: input.originId,
      destinationId: input.destinationId,
      departureDate: input.departureDate,
      currency: 'INR',
      status: 'pending',
    })

    try {
      const response = await client.post(
        AERONFLY_BUS_PATHS.search,
        {
          client_referenceId: search.clientReferenceId,
          departure_date: input.departureDate,
          origin_id: Number(input.originId),
          destination_id: Number(input.destinationId),
          currency: 'INR',
        },
        userId
      )
      const mapped = mapBusSearch(response.body)
      search.traceId = mapped.traceId
      search.resultsJson = mapped.results
      search.vendorPayload = response.body
      search.status = mapped.status === 'SUCCESS' && mapped.traceId ? 'completed' : 'failed'
      search.errorMessage =
        search.status === 'completed' ? null : mapped.message || 'Bus search failed.'
      await search.save()
    } catch (error) {
      search.status = error instanceof AeronflyConfigError ? 'supplier_unconfigured' : 'failed'
      search.errorMessage = error instanceof Error ? error.message : 'Search failed.'
      await search.save()
    }

    return search
  }

  async loadTrip(userId: number, search: BusSearch, token: string) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const selected = ((search.resultsJson as Array<{ token: string }>) ?? []).find(
      (row) => row.token === token
    )
    if (!selected) {
      throw new Error('That bus is not part of this search.')
    }

    const seats = await client.post(
      AERONFLY_BUS_PATHS.seatLayout,
      {
        client_referenceId: search.clientReferenceId,
        trace_id: search.traceId,
        token,
      },
      userId
    )
    const boarding = await client.post(
      AERONFLY_BUS_PATHS.boardingPoint,
      {
        client_referenceId: search.clientReferenceId,
        trace_id: search.traceId,
        token,
      },
      userId
    )
    const mappedSeats = mapBusSeats(seats.body)
    const mappedBoarding = mapBusBoarding(boarding.body)
    search.selectionJson = {
      token,
      seats: mappedSeats,
      boarding: mappedBoarding.boarding,
      dropping: mappedBoarding.dropping,
    }
    await search.save()
    return search.selectionJson
  }

  async checkout(
    userId: number,
    search: BusSearch,
    input: {
      token: string
      seatNo: string
      boardingPointId: string
      droppingPointId: string
      fname: string
      lname: string
      gender: string
      age: number
      email: string
      mobile: string
      address: string
    }
  ) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const selection = asRecord(search.selectionJson)
    const seats = Array.isArray(selection?.seats)
      ? (selection?.seats as Array<{ seatNo: string; totalPaise: number | null }>)
      : []
    const amountPaise = selectedSeatPaise(seats, input.seatNo)
    if (amountPaise === null) {
      throw new Error('Select an available seat with a published fare.')
    }

    const existing = await BusBooking.query()
      .where('bus_search_id', search.id)
      .where('token', input.token)
      .first()
    if (existing) {
      return existing
    }

    const passengers = [
      {
        fname: input.fname,
        lname: input.lname,
        gender: input.gender,
        age: input.age,
        email: input.email,
        mobile: input.mobile,
        address: input.address,
        seat_no: input.seatNo,
      },
    ]

    const booking = await BusBooking.create({
      userId,
      busSearchId: search.id,
      checkoutReferenceId: newClientReferenceId('BBK'),
      status: TravelBookingStatus.initiated,
      amountPaise,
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
      await client.post(
        AERONFLY_BUS_PATHS.block,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: search.traceId,
          token: input.token,
          boarding_point_id: Number(input.boardingPointId),
          dropping_point_id: Number(input.droppingPointId),
          passengers,
        },
        userId
      )
      const booked = await client.post(
        AERONFLY_BUS_PATHS.book,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: search.traceId,
          token: input.token,
          boarding_point_id: Number(input.boardingPointId),
          dropping_point_id: Number(input.droppingPointId),
          passengers,
        },
        userId
      )
      const mapped = mapBusBook(booked.body)
      booking.vendorPayload = booked.body
      if (mapped.bookingId) {
        booking.vendorBookingId = mapped.bookingId
      }
      if (mapped.pnr) {
        booking.vendorPnr = mapped.pnr
      }
      await booking.save()
      if (isVendorFailed(mapped.status)) {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mapped.message || 'Bus book failed.',
        })
        return booking
      }
      if (mapped.status !== 'SUCCESS' || !mapped.bookingId) {
        await markAwaiting(
          booking,
          new Error(mapped.message || 'Bus book result is unknown. Reconcile before retry.')
        )
        return booking
      }
      booking.status = TravelBookingStatus.confirmed
      booking.errorMessage = null
      await booking.save()
    } catch (error) {
      await handleBookFailure({ product: PRODUCT, booking, paymentSourceType: SOURCE, error })
    }

    return booking
  }

  async reconcile(booking: BusBooking) {
    if (booking.status !== TravelBookingStatus.awaiting) {
      return booking
    }
    const bookingId = asPositiveInt(booking.vendorBookingId)
    if (!booking.traceId || bookingId === null) {
      booking.errorMessage =
        'Reconcile needs the stored trace id, checkout reference, and vendor booking id. The booking stays awaiting.'
      await booking.save()
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_BUS_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: booking.traceId,
          booking_id: bookingId,
        },
        booking.userId
      )
      const mapped = mapBusBook(fetched.body)
      booking.vendorPayload = fetched.body
      if (mapped.status === 'SUCCESS' && (mapped.bookingId || mapped.pnr)) {
        booking.vendorBookingId = mapped.bookingId ?? booking.vendorBookingId
        booking.vendorPnr = mapped.pnr ?? booking.vendorPnr
        booking.status = TravelBookingStatus.confirmed
        booking.errorMessage = null
        await booking.save()
        return booking
      }
      if (mapped.status === 'FAILED') {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mapped.message || 'Reconcile proved the bus booking was not confirmed.',
        })
        return booking
      }
      booking.errorMessage = mapped.message || 'Reconcile could not prove the bus booking.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Reconcile could not prove the bus booking.'
      await booking.save()
    }
    return booking
  }

  async cancel(booking: BusBooking, remarks: string) {
    const bookingId = asPositiveInt(booking.vendorBookingId)
    if (booking.status !== TravelBookingStatus.confirmed || bookingId === null) {
      booking.errorMessage = 'Only confirmed bus bookings can be cancelled.'
      await booking.save()
      return booking
    }
    try {
      const cancelled = await client.post(
        AERONFLY_BUS_PATHS.cancel,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: bookingId,
          remarks,
        },
        booking.userId
      )
      const mapped = mapBusCancel(cancelled.body)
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
        mapped.requestStatus &&
        !isPendingCancelStatus(mapped.requestStatus)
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

  async pollCancel(booking: BusBooking) {
    if (booking.status !== TravelBookingStatus.cancelPending || !booking.cancelRequestId) {
      booking.errorMessage = booking.cancelRequestId
        ? booking.errorMessage
        : 'Cancel status needs the stored request id.'
      await booking.save()
      return booking
    }
    try {
      const polled = await client.post(
        AERONFLY_BUS_PATHS.cancellationDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: booking.traceId,
          request_id: [booking.cancelRequestId],
        },
        booking.userId
      )
      const mapped = mapBusCancel(polled.body)
      booking.cancelPayload = polled.body
      if (
        mapped.refundPaise !== null &&
        mapped.requestStatus &&
        !isPendingCancelStatus(mapped.requestStatus)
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
