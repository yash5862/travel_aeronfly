import HotelSearch from '#models/hotel_search'
import HotelBooking from '#models/hotel_booking'
import AeronflyProductClient, {
  AeronflyCallError,
  AeronflyConfigError,
} from '#services/aeronfly/product_client'
import { AERONFLY_HOTEL_PATHS } from '#constants/aeronfly/product_endpoints'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import {
  hotelSearchUsable,
  mapHotelBook,
  mapHotelBookingDetails,
  mapHotelCancel,
  mapHotelLocations,
  mapHotelPreBook,
  mapHotelRooms,
  mapHotelSearch,
} from '#services/hotels/hotel_mapper'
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

const client = new AeronflyProductClient('hotel')
const PRODUCT = 'hotel'
const SOURCE = 'hotel_booking'

export default class HotelService {
  async locations(userId: number, query: string) {
    const response = await client.get(AERONFLY_HOTEL_PATHS.locations, { query }, userId)
    return mapHotelLocations(response.body)
  }

  async search(
    userId: number,
    input: {
      locationQuery?: string
      locationType: string
      locationId: string
      checkinDate: string
      checkoutDate: string
      nationality: string
      adults: number
      children: number
    }
  ) {
    const search = await HotelSearch.create({
      userId,
      clientReferenceId: newClientReferenceId('HTL'),
      locationQuery: input.locationQuery ?? null,
      locationType: input.locationType,
      locationId: input.locationId,
      checkinDate: input.checkinDate,
      checkoutDate: input.checkoutDate,
      nationality: input.nationality,
      adults: input.adults,
      children: input.children,
      status: 'pending',
    })

    try {
      const response = await client.post(
        AERONFLY_HOTEL_PATHS.search,
        {
          client_referenceId: search.clientReferenceId,
          checkin_date: input.checkinDate,
          checkout_date: input.checkoutDate,
          guest_rooms: [{ adults: input.adults, children: input.children }],
          nationality: input.nationality,
          location: { type: input.locationType, id: input.locationId },
        },
        userId
      )
      let mapped = mapHotelSearch(response.body)
      search.traceId = mapped.traceId
      search.vendorPayload = response.body

      if (mapped.traceId && mapped.searchStatus === 'inProgress') {
        mapped = await this.pollSearch(userId, mapped.traceId, mapped)
        search.vendorPayload = mapped
      }

      if (!hotelSearchUsable(mapped) && mapped.searchStatus === 'inProgress') {
        search.status = 'ops_visible'
        search.errorMessage =
          'Hotel search details are still in progress or unusable. Poll GET /search_hotel/{trace_id} with the stored trace id. Do not invent results.'
        search.resultsJson = mapped.results
        await search.save()
        return search
      }

      if (!mapped.traceId) {
        search.status = 'ops_visible'
        search.errorMessage =
          'Hotel search did not return a usable trace id. Search details stay closed.'
        await search.save()
        return search
      }

      search.resultsJson = mapped.results
      search.status = mapped.status === 'SUCCESS' ? 'completed' : 'failed'
      search.errorMessage =
        search.status === 'completed' ? null : mapped.message || 'Search failed.'
      await search.save()
    } catch (error) {
      search.status = error instanceof AeronflyConfigError ? 'supplier_unconfigured' : 'failed'
      search.errorMessage = error instanceof Error ? error.message : 'Search failed.'
      await search.save()
    }

    return search
  }

  async pollStoredSearch(userId: number, search: HotelSearch) {
    if (!search.traceId) {
      search.status = 'ops_visible'
      search.errorMessage = 'Hotel search details need a stored trace id.'
      await search.save()
      return search
    }
    try {
      const mapped = await this.pollSearch(
        userId,
        search.traceId,
        mapHotelSearch(search.vendorPayload)
      )
      search.resultsJson = mapped.results
      search.status = hotelSearchUsable(mapped) ? 'completed' : 'ops_visible'
      search.errorMessage =
        search.status === 'completed'
          ? null
          : 'Hotel search details response was unusable. Results stay ops-visible.'
      await search.save()
    } catch (error) {
      search.status = 'ops_visible'
      search.errorMessage = error instanceof Error ? error.message : 'Hotel search poll failed.'
      await search.save()
    }
    return search
  }

  async loadRooms(userId: number, search: HotelSearch, hotelCode: string) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const response = await client.post(
      AERONFLY_HOTEL_PATHS.roomDetails,
      {
        client_referenceId: search.clientReferenceId,
        trace_id: search.traceId,
        hotel_code: hotelCode,
      },
      userId
    )
    const mapped = mapHotelRooms(response.body)
    search.selectionJson = {
      hotelCode,
      rooms: mapped.rooms,
      vendor: response.body,
    }
    await search.save()
    return mapped
  }

  async preBook(userId: number, search: HotelSearch, reservationCode: string, hotelCode: string) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const response = await client.post(
      AERONFLY_HOTEL_PATHS.preBook,
      {
        client_referenceId: search.clientReferenceId,
        reservation_code: reservationCode,
        trace_id: search.traceId,
        hotel_code: hotelCode,
      },
      userId
    )
    const mapped = mapHotelPreBook(response.body)
    if (mapped.status !== 'SUCCESS' || mapped.netPaise === null || !mapped.reservationCode) {
      throw new Error(mapped.message || 'Pre-book did not return a usable fare.')
    }
    search.selectionJson = {
      ...(asRecord(search.selectionJson) ?? {}),
      hotelCode,
      reservationCode: mapped.reservationCode,
      netAmount: mapped.netAmount,
      amountPaise: mapped.netPaise,
      packagedFare: mapped.packagedFare,
      packagedDetailsRequired: mapped.packagedDetailsRequired,
      preBook: response.body,
    }
    await search.save()
    return mapped
  }

  async checkout(
    userId: number,
    search: HotelSearch,
    guest: {
      title: string
      firstName: string
      lastName: string
      mobile: string
      email: string
      city: string
      state: string
      pincode: string
    }
  ) {
    const selection = asRecord(search.selectionJson)
    const amountPaise = typeof selection?.amountPaise === 'number' ? selection.amountPaise : null
    const reservationCode =
      typeof selection?.reservationCode === 'string' ? selection.reservationCode : null
    const hotelCode = typeof selection?.hotelCode === 'string' ? selection.hotelCode : null
    const netAmount = typeof selection?.netAmount === 'number' ? selection.netAmount : null
    if (
      !search.traceId ||
      !reservationCode ||
      !hotelCode ||
      amountPaise === null ||
      netAmount === null
    ) {
      throw new Error('Pre-book a room before checkout.')
    }

    const existing = await HotelBooking.findBy('hotel_search_id', search.id)
    if (existing) {
      return existing
    }

    const booking = await HotelBooking.create({
      userId,
      hotelSearchId: search.id,
      checkoutReferenceId: newClientReferenceId('HBK'),
      status: TravelBookingStatus.initiated,
      amountPaise,
      traceId: search.traceId,
      payloadJson: { guest, reservationCode, hotelCode, netAmount },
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
        AERONFLY_HOTEL_PATHS.book,
        {
          client_referenceId: booking.checkoutReferenceId,
          reservation_code: reservationCode,
          trace_id: search.traceId,
          hotel_code: hotelCode,
          nationality: search.nationality,
          net_amount: netAmount,
          room: [
            {
              guest_details: [
                {
                  is_lead_guest: true,
                  title: guest.title,
                  first_name: guest.firstName,
                  last_name: guest.lastName,
                  mobile: guest.mobile,
                  email: guest.email,
                  guest_type: 'adult',
                },
              ],
            },
          ],
          packaged_fare: selection?.packagedFare === true,
          packaged_details_required: selection?.packagedDetailsRequired === true,
          contact_details: {
            mobile_country_code: '+91',
            city: guest.city,
            state: guest.state,
            pincode: guest.pincode,
          },
        },
        userId
      )
      const mapped = mapHotelBook(booked.body)
      booking.vendorPayload = booked.body
      if (mapped.bookingId) {
        booking.vendorBookingId = mapped.bookingId
      }
      await booking.save()
      if (mapped.priceChanged) {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: 'The supplier changed this fare after debit.',
        })
        return booking
      }
      if (isVendorFailed(mapped.status)) {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mapped.message || 'Hotel book failed.',
        })
        return booking
      }
      if (mapped.status !== 'SUCCESS' || !mapped.bookingId || !mapped.confirmed) {
        await markAwaiting(
          booking,
          new Error(mapped.message || 'Hotel book result is unknown. Reconcile before retry.')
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

  async reconcile(booking: HotelBooking) {
    if (booking.status !== TravelBookingStatus.awaiting) {
      return booking
    }
    if (!booking.vendorBookingId && !booking.checkoutReferenceId) {
      booking.errorMessage = 'Reconcile needs the stored checkout reference.'
      await booking.save()
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_HOTEL_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          ...(booking.vendorBookingId ? { booking_id: booking.vendorBookingId } : {}),
        },
        booking.userId
      )
      const mapped = mapHotelBookingDetails(fetched.body)
      booking.vendorPayload = fetched.body
      if (mapped.status === 'SUCCESS' && mapped.confirmed && mapped.bookingId) {
        booking.vendorBookingId = mapped.bookingId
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
          message: mapped.message || 'Reconcile proved the hotel booking was not confirmed.',
        })
        return booking
      }
      booking.errorMessage =
        mapped.message || 'Reconcile could not prove the hotel booking. It stays awaiting.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Reconcile could not prove the hotel booking.'
      await booking.save()
    }
    return booking
  }

  async cancel(booking: HotelBooking, remarks: string) {
    if (booking.status !== TravelBookingStatus.confirmed || !booking.vendorBookingId) {
      booking.errorMessage = 'Only confirmed hotel bookings with a vendor id can be cancelled.'
      await booking.save()
      return booking
    }
    try {
      const cancelled = await client.post(
        AERONFLY_HOTEL_PATHS.cancel,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: Number(booking.vendorBookingId),
          remarks,
        },
        booking.userId
      )
      const mapped = mapHotelCancel(cancelled.body)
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

  async pollCancel(booking: HotelBooking) {
    if (booking.status !== TravelBookingStatus.cancelPending) {
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_HOTEL_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          ...(booking.vendorBookingId ? { booking_id: booking.vendorBookingId } : {}),
        },
        booking.userId
      )
      booking.cancelPayload = fetched.body
      const details = asRecord(asRecord(fetched.body)?.booking_details)
      const cancel = asRecord(details?.cancellation_details)
      const mapped = mapHotelCancel({
        status: 'SUCCESS',
        cancellation_details: cancel,
      })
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

  private async pollSearch(
    userId: number,
    traceId: string,
    fallback: ReturnType<typeof mapHotelSearch>
  ) {
    try {
      const encoded = encodeURIComponent(traceId)
      const response = await client.get(`${AERONFLY_HOTEL_PATHS.search}/${encoded}`, {}, userId)
      const mapped = mapHotelSearch(response.body)
      if (!mapped.traceId && mapped.results.length === 0) {
        return {
          ...fallback,
          searchStatus: fallback.searchStatus,
          results: fallback.results,
        }
      }
      return mapped.traceId ? mapped : { ...mapped, traceId }
    } catch (error) {
      if (error instanceof AeronflyCallError || error instanceof AeronflyConfigError) {
        return fallback
      }
      throw error
    }
  }
}

export { WalletError }
