import type { HttpContext } from '@adonisjs/core/http'
import InsuranceSearch from '#models/insurance_search'
import InsuranceBooking from '#models/insurance_booking'
import InsuranceService from '#services/insurance/insurance_service'
import { publicProductSearchSupplier } from '#helpers/aeronfly/public_supplier'
import {
  insuranceCheckoutValidator,
  insuranceSearchValidator,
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

const insurance = new InsuranceService()

async function visibleBooking(userId: number, id: string, canViewAll: boolean) {
  const booking = await InsuranceBooking.find(id)
  if (!booking) {
    return null
  }
  if (booking.userId !== userId && !canViewAll) {
    return null
  }
  return booking
}

export default class InsuranceController {
  async index({ inertia }: HttpContext) {
    return inertia.render('insurance/search', {
      supplier: await publicProductSearchSupplier('insurance'),
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(insuranceSearchValidator)
    try {
      const search = await insurance.search(auth.user!.id, {
        category: payload.category,
        coverageRegion: payload.coverageRegion,
        planType: payload.planType,
        departureDate: payload.departureDate,
        passengerCount: payload.passengerCount,
        passengerAges: [payload.passengerAge],
      })
      return response.redirect().toPath(`/insurance/searches/${search.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Search failed.')
      return response.redirect().back()
    }
  }

  async show({ auth, inertia, params, response }: HttpContext) {
    const search = await InsuranceSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    const results = Array.isArray(search.resultsJson) ? search.resultsJson : []
    return inertia.render('insurance/results', {
      search: {
        id: search.id,
        status: search.status,
        errorMessage: search.errorMessage,
        results: results.map((row) => {
          const record = asRecord(row) ?? {}
          return {
            token: String(record.token ?? ''),
            fareLabel:
              typeof record.totalPaise === 'number'
                ? formatPaise(record.totalPaise)
                : 'Fare unavailable',
          }
        }),
      },
    })
  }

  async checkout({ auth, params, request, response, session }: HttpContext) {
    const search = await InsuranceSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const payload = await request.validateUsing(insuranceCheckoutValidator)
    try {
      const booking = await insurance.checkout(auth.user!.id, search, payload)
      return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
    } catch (error) {
      session.flash(
        'error',
        error instanceof WalletError || error instanceof Error ? error.message : 'Checkout failed.'
      )
      return response.redirect().back()
    }
  }

  async showBooking({ auth, inertia, params, response }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.insurance.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    return inertia.render('travel/booking', {
      product: 'insurance',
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
          'service.insurance',
          'report.insurance.view'
        ),
        canCancel: await canCancelProductBooking(auth.user!, booking, 'service.insurance'),
        canPollCancel: await canPollProductCancel(
          auth.user!,
          booking,
          'service.insurance',
          'report.insurance.view'
        ),
        basePath: '/insurance/bookings',
      },
    })
  }

  async reconcile({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.insurance.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canReconcileProductBooking(
        auth.user!,
        booking,
        'service.insurance',
        'report.insurance.view'
      ))
    ) {
      session.flash('error', 'You cannot reconcile this booking.')
      return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
    }
    await insurance.reconcile(booking)
    return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
  }

  async cancel({ auth, params, request, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.insurance.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canCancelProductBooking(auth.user!, booking, 'service.insurance'))) {
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
    }
    const { remarks } = await request.validateUsing(travelCancelValidator)
    await insurance.cancel(booking, remarks)
    return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
  }

  async cancelStatus({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.insurance.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canPollProductCancel(
        auth.user!,
        booking,
        'service.insurance',
        'report.insurance.view'
      ))
    ) {
      session.flash('error', 'You cannot poll cancel status for this booking.')
      return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
    }
    await insurance.pollCancel(booking)
    return response.redirect().toPath(`/insurance/bookings/${booking.id}`)
  }

  async report({ auth, inertia }: HttpContext) {
    const query = InsuranceBooking.query().orderBy('id', 'desc').limit(100)
    if (!(await canViewProductBookings(auth.user!, 'report.insurance.view'))) {
      query.where('user_id', auth.user!.id)
    }
    const bookings = await query
    return inertia.render('travel/report', {
      product: 'Insurance',
      bookings: bookings.map((booking) => ({
        id: booking.id,
        reference: booking.checkoutReferenceId,
        status: booking.status,
        amount: formatPaise(coerceWalletPaise(booking.amountPaise)),
        href: `/insurance/bookings/${booking.id}`,
      })),
    })
  }
}
