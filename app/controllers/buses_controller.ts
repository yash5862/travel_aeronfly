import type { HttpContext } from '@adonisjs/core/http'
import BusSearch from '#models/bus_search'
import BusBooking from '#models/bus_booking'
import BusService from '#services/buses/bus_service'
import { publicProductSearchSupplier } from '#helpers/aeronfly/public_supplier'
import {
  busCheckoutValidator,
  busSearchValidator,
  busSelectValidator,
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
import { busCitySuggestValidator } from '#validators/travel/suggest'

const buses = new BusService()

async function visibleBooking(userId: number, id: string, canViewAll: boolean) {
  const booking = await BusBooking.find(id)
  if (!booking) {
    return null
  }
  if (booking.userId !== userId && !canViewAll) {
    return null
  }
  return booking
}

export default class BusesController {
  async index({ inertia }: HttpContext) {
    return inertia.render('buses/search', {
      supplier: await publicProductSearchSupplier('bus'),
      defaults: travelSearchDates(),
    })
  }

  async citiesJson({ auth, request, response }: HttpContext) {
    const { q } = await request.validateUsing(busCitySuggestValidator)
    const needle = (q ?? '').trim()
    const searches = await BusSearch.query()
      .where('user_id', auth.user!.id)
      .orderBy('id', 'desc')
      .limit(40)

    const ids = new Set<string>()
    for (const search of searches) {
      ids.add(search.originId)
      ids.add(search.destinationId)
    }
    if (/^\d+$/.test(needle)) {
      ids.add(needle)
    }

    const cities = [...ids]
      .filter((id) => !needle || id.includes(needle))
      .slice(0, 8)
      .map((id) => ({
        id,
        name: `Vendor city id ${id}`,
        hint: 'AeronFly City List is unpublished',
      }))

    return response.ok({ cities })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(busSearchValidator)
    try {
      const search = await buses.search(auth.user!.id, payload)
      return response.redirect().toPath(`/buses/searches/${search.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Search failed.')
      return response.redirect().back()
    }
  }

  async show({ auth, inertia, params, response }: HttpContext) {
    const search = await BusSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    const results = Array.isArray(search.resultsJson) ? search.resultsJson : []
    const selection = asRecord(search.selectionJson)
    return inertia.render('buses/results', {
      search: {
        id: search.id,
        originId: search.originId,
        destinationId: search.destinationId,
        departureDate: search.departureDate,
        status: search.status,
        errorMessage: search.errorMessage,
        results: results.map((row) => {
          const record = asRecord(row) ?? {}
          return {
            token: String(record.token ?? ''),
            travelName: String(record.travelName ?? ''),
            busType: String(record.busType ?? ''),
            fareLabel:
              typeof record.totalPaise === 'number'
                ? formatPaise(record.totalPaise)
                : 'Fare unavailable',
          }
        }),
        token: typeof selection?.token === 'string' ? selection.token : '',
        seats: Array.isArray(selection?.seats) ? selection.seats : [],
        boarding: Array.isArray(selection?.boarding) ? selection.boarding : [],
        dropping: Array.isArray(selection?.dropping) ? selection.dropping : [],
      },
    })
  }

  async select({ auth, params, request, response, session }: HttpContext) {
    const search = await BusSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const { token } = await request.validateUsing(busSelectValidator)
    try {
      await buses.loadTrip(auth.user!.id, search, token)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Seat layout failed.')
    }
    return response.redirect().toPath(`/buses/searches/${search.id}`)
  }

  async checkout({ auth, params, request, response, session }: HttpContext) {
    const search = await BusSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const payload = await request.validateUsing(busCheckoutValidator)
    try {
      const booking = await buses.checkout(auth.user!.id, search, payload)
      return response.redirect().toPath(`/buses/bookings/${booking.id}`)
    } catch (error) {
      session.flash(
        'error',
        error instanceof WalletError || error instanceof Error ? error.message : 'Checkout failed.'
      )
      return response.redirect().back()
    }
  }

  async showBooking({ auth, inertia, params, response }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.bus.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    return inertia.render('travel/booking', {
      product: 'bus',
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
          'service.bus',
          'report.bus.view'
        ),
        canCancel: await canCancelProductBooking(auth.user!, booking, 'service.bus'),
        canPollCancel: await canPollProductCancel(
          auth.user!,
          booking,
          'service.bus',
          'report.bus.view'
        ),
        basePath: '/buses/bookings',
      },
    })
  }

  async reconcile({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.bus.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canReconcileProductBooking(auth.user!, booking, 'service.bus', 'report.bus.view'))
    ) {
      session.flash('error', 'You cannot reconcile this booking.')
      return response.redirect().toPath(`/buses/bookings/${booking.id}`)
    }
    await buses.reconcile(booking)
    return response.redirect().toPath(`/buses/bookings/${booking.id}`)
  }

  async cancel({ auth, params, request, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.bus.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canCancelProductBooking(auth.user!, booking, 'service.bus'))) {
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/buses/bookings/${booking.id}`)
    }
    const { remarks } = await request.validateUsing(travelCancelValidator)
    await buses.cancel(booking, remarks)
    return response.redirect().toPath(`/buses/bookings/${booking.id}`)
  }

  async cancelStatus({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.bus.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canPollProductCancel(auth.user!, booking, 'service.bus', 'report.bus.view'))) {
      session.flash('error', 'You cannot poll cancel status for this booking.')
      return response.redirect().toPath(`/buses/bookings/${booking.id}`)
    }
    await buses.pollCancel(booking)
    return response.redirect().toPath(`/buses/bookings/${booking.id}`)
  }

  async report({ auth, inertia }: HttpContext) {
    const query = BusBooking.query().orderBy('id', 'desc').limit(100)
    if (!(await canViewProductBookings(auth.user!, 'report.bus.view'))) {
      query.where('user_id', auth.user!.id)
    }
    const bookings = await query
    return inertia.render('travel/report', {
      product: 'Bus',
      bookings: bookings.map((booking) => ({
        id: booking.id,
        reference: booking.checkoutReferenceId,
        status: booking.status,
        amount: formatPaise(coerceWalletPaise(booking.amountPaise)),
        href: `/buses/bookings/${booking.id}`,
      })),
    })
  }
}
