import type { HttpContext } from '@adonisjs/core/http'
import HotelSearch from '#models/hotel_search'
import HotelBooking from '#models/hotel_booking'
import HotelService from '#services/hotels/hotel_service'
import { publicProductSearchSupplier } from '#helpers/aeronfly/public_supplier'
import {
  hotelCheckoutValidator,
  hotelLocationValidator,
  hotelPreBookValidator,
  hotelRoomValidator,
  hotelSearchValidator,
  travelCancelValidator,
} from '#validators/travel/products'
import { formatPaise } from '#helpers/money/paise'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  canCancelProductBooking,
  canPollProductCancel,
  canReconcileProductBooking,
  canViewProductBookings,
} from '#helpers/auth/travel_visibility'
import WalletError from '#exceptions/wallet_error'
import { asRecord } from '#services/travel/payload'
import { travelSearchDates } from '#helpers/travel/search_dates'
import { hotelLocationSuggestValidator } from '#validators/travel/suggest'
import { assertTravelServiceAvailable } from '#helpers/travel/service_availability'
import TravelServiceUnavailableError from '#exceptions/travel_service_unavailable_error'

const hotels = new HotelService()

async function visibleBooking(userId: number, id: string, canViewAll: boolean) {
  const booking = await HotelBooking.find(id)
  if (!booking) {
    return null
  }
  if (booking.userId !== userId && !canViewAll) {
    return null
  }
  return booking
}

export default class HotelsController {
  async index({ inertia }: HttpContext) {
    return inertia.render('hotels/search', {
      supplier: await publicProductSearchSupplier('hotel'),
      locations: [],
      defaults: travelSearchDates(),
    })
  }

  async locationsJson({ auth, request, response }: HttpContext) {
    const { q } = await request.validateUsing(hotelLocationSuggestValidator)
    try {
      await assertTravelServiceAvailable('hotel')
      const locations = await hotels.locations(auth.user!.id, q)
      return response.ok({ locations })
    } catch (error) {
      const message =
        error instanceof TravelServiceUnavailableError || error instanceof Error
          ? error.message
          : 'Location search failed.'
      return response.unprocessableEntity({
        locations: [],
        message,
      })
    }
  }

  async locations({ auth, request, inertia, session }: HttpContext) {
    const { query } = await request.validateUsing(hotelLocationValidator)
    try {
      const locations = await hotels.locations(auth.user!.id, query)
      return inertia.render('hotels/search', {
        supplier: await publicProductSearchSupplier('hotel'),
        locations,
        query,
        defaults: travelSearchDates(),
      })
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Location search failed.')
      return inertia.render('hotels/search', {
        supplier: await publicProductSearchSupplier('hotel'),
        locations: [],
        query,
        defaults: travelSearchDates(),
      })
    }
  }

  async store({ auth, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(hotelSearchValidator)
    try {
      const search = await hotels.search(auth.user!.id, payload)
      return response.redirect().toPath(`/hotels/searches/${search.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Search failed.')
      return response.redirect().back()
    }
  }

  async show({ auth, inertia, params, response }: HttpContext) {
    const search = await HotelSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    const results = Array.isArray(search.resultsJson) ? search.resultsJson : []
    const selection = asRecord(search.selectionJson)
    return inertia.render('hotels/results', {
      search: {
        id: search.id,
        status: search.status,
        errorMessage: search.errorMessage,
        checkinDate: search.checkinDate,
        checkoutDate: search.checkoutDate,
        results: results.map((row) => {
          const record = asRecord(row) ?? {}
          return {
            hotelCode: String(record.hotelCode ?? ''),
            hotelName: String(record.hotelName ?? ''),
            address: String(record.address ?? ''),
            fareLabel:
              typeof record.totalPaise === 'number'
                ? formatPaise(record.totalPaise)
                : 'Fare unavailable',
          }
        }),
        rooms: Array.isArray(selection?.rooms) ? selection.rooms : [],
        hotelCode: typeof selection?.hotelCode === 'string' ? selection.hotelCode : '',
        amountPaise: typeof selection?.amountPaise === 'number' ? selection.amountPaise : null,
        fareLabel:
          typeof selection?.amountPaise === 'number' ? formatPaise(selection.amountPaise) : null,
      },
    })
  }

  async poll({ auth, params, response, session }: HttpContext) {
    const search = await HotelSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    await hotels.pollStoredSearch(auth.user!.id, search)
    session.flash('success', 'Hotel search details were polled with the stored trace id.')
    return response.redirect().toPath(`/hotels/searches/${search.id}`)
  }

  async rooms({ auth, params, request, response, session }: HttpContext) {
    const search = await HotelSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const { hotelCode } = await request.validateUsing(hotelRoomValidator)
    try {
      await hotels.loadRooms(auth.user!.id, search, hotelCode)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Room details failed.')
    }
    return response.redirect().toPath(`/hotels/searches/${search.id}`)
  }

  async preBook({ auth, params, request, response, session }: HttpContext) {
    const search = await HotelSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const payload = await request.validateUsing(hotelPreBookValidator)
    try {
      await hotels.preBook(auth.user!.id, search, payload.reservationCode, payload.hotelCode)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Pre-book failed.')
    }
    return response.redirect().toPath(`/hotels/searches/${search.id}`)
  }

  async checkout({ auth, params, request, response, session }: HttpContext) {
    const search = await HotelSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const payload = await request.validateUsing(hotelCheckoutValidator)
    try {
      const booking = await hotels.checkout(auth.user!.id, search, payload)
      return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
    } catch (error) {
      session.flash(
        'error',
        error instanceof WalletError || error instanceof Error ? error.message : 'Checkout failed.'
      )
      return response.redirect().back()
    }
  }

  async showBooking({ auth, inertia, params, response }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.hotel.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    return inertia.render('travel/booking', {
      product: 'hotel',
      booking: {
        id: booking.id,
        status: booking.status,
        reference: booking.checkoutReferenceId,
        vendorBookingId: booking.vendorBookingId,
        fareLabel: formatPaise(coerceWalletPaise(booking.amountPaise)),
        errorMessage: booking.errorMessage,
        confirmedRefundLabel:
          booking.confirmedRefundPaise === null
            ? null
            : formatPaise(coerceWalletPaise(booking.confirmedRefundPaise)),
        canReconcile: await canReconcileProductBooking(
          auth.user!,
          booking,
          'service.hotel',
          'report.hotel.view'
        ),
        canCancel: await canCancelProductBooking(auth.user!, booking, 'service.hotel'),
        canPollCancel: await canPollProductCancel(
          auth.user!,
          booking,
          'service.hotel',
          'report.hotel.view'
        ),
        basePath: '/hotels/bookings',
      },
    })
  }

  async reconcile({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.hotel.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canReconcileProductBooking(auth.user!, booking, 'service.hotel', 'report.hotel.view'))
    ) {
      session.flash('error', 'You cannot reconcile this booking.')
      return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
    }
    await hotels.reconcile(booking)
    session.flash('success', 'Hotel booking reconcile finished.')
    return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
  }

  async cancel({ auth, params, request, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.hotel.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canCancelProductBooking(auth.user!, booking, 'service.hotel'))) {
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
    }
    const { remarks } = await request.validateUsing(travelCancelValidator)
    await hotels.cancel(booking, remarks)
    return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
  }

  async cancelStatus({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.hotel.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canPollProductCancel(auth.user!, booking, 'service.hotel', 'report.hotel.view'))) {
      session.flash('error', 'You cannot poll cancel status for this booking.')
      return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
    }
    await hotels.pollCancel(booking)
    return response.redirect().toPath(`/hotels/bookings/${booking.id}`)
  }

  async report({ auth, inertia }: HttpContext) {
    const query = HotelBooking.query().orderBy('id', 'desc').limit(100)
    if (!(await canViewProductBookings(auth.user!, 'report.hotel.view'))) {
      query.where('user_id', auth.user!.id)
    }
    const bookings = await query
    return inertia.render('travel/report', {
      product: 'Hotel',
      bookings: bookings.map((booking) => ({
        id: booking.id,
        reference: booking.checkoutReferenceId,
        status: booking.status,
        amount: formatPaise(coerceWalletPaise(booking.amountPaise)),
        href: `/hotels/bookings/${booking.id}`,
      })),
    })
  }
}
