import type { HttpContext } from '@adonisjs/core/http'
import TransferSearch from '#models/transfer_search'
import TransferBooking from '#models/transfer_booking'
import TransferService from '#services/transfers/transfer_service'
import { publicProductSearchSupplier } from '#helpers/aeronfly/public_supplier'
import {
  transferCheckoutValidator,
  transferSearchValidator,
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

const transfers = new TransferService()

async function visibleBooking(userId: number, id: string, canViewAll: boolean) {
  const booking = await TransferBooking.find(id)
  if (!booking) {
    return null
  }
  if (booking.userId !== userId && !canViewAll) {
    return null
  }
  return booking
}

export default class TransfersController {
  async index({ inertia }: HttpContext) {
    return inertia.render('transfers/search', {
      supplier: await publicProductSearchSupplier('transfer'),
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(transferSearchValidator)
    try {
      const search = await transfers.search(auth.user!.id, payload)
      return response.redirect().toPath(`/transfers/searches/${search.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Search failed.')
      return response.redirect().back()
    }
  }

  async show({ auth, inertia, params, response }: HttpContext) {
    const search = await TransferSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    const results = Array.isArray(search.resultsJson) ? search.resultsJson : []
    return inertia.render('transfers/results', {
      search: {
        id: search.id,
        countryCode: search.countryCode,
        destinationId: search.destinationId,
        pickupDate: search.pickupDate,
        status: search.status,
        errorMessage: search.errorMessage,
        results: results.map((row) => {
          const record = asRecord(row) ?? {}
          return {
            token: String(record.token ?? ''),
            vehicleId: String(record.vehicleId ?? ''),
            vehicleType: String(record.vehicleType ?? ''),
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
    const search = await TransferSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      return response.notFound()
    }
    const payload = await request.validateUsing(transferCheckoutValidator)
    try {
      const booking = await transfers.checkout(auth.user!.id, search, payload)
      return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
    } catch (error) {
      session.flash(
        'error',
        error instanceof WalletError || error instanceof Error ? error.message : 'Checkout failed.'
      )
      return response.redirect().back()
    }
  }

  async showBooking({ auth, inertia, params, response }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.transfer.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }
    return inertia.render('travel/booking', {
      product: 'transfer',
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
          'service.transfer',
          'report.transfer.view'
        ),
        canCancel: await canCancelProductBooking(auth.user!, booking, 'service.transfer'),
        canPollCancel: await canPollProductCancel(
          auth.user!,
          booking,
          'service.transfer',
          'report.transfer.view'
        ),
        basePath: '/transfers/bookings',
      },
    })
  }

  async reconcile({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.transfer.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canReconcileProductBooking(
        auth.user!,
        booking,
        'service.transfer',
        'report.transfer.view'
      ))
    ) {
      session.flash('error', 'You cannot reconcile this booking.')
      return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
    }
    await transfers.reconcile(booking)
    return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
  }

  async cancel({ auth, params, request, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.transfer.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (!(await canCancelProductBooking(auth.user!, booking, 'service.transfer'))) {
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
    }
    const { remarks } = await request.validateUsing(travelCancelValidator)
    await transfers.cancel(booking, remarks)
    return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
  }

  async cancelStatus({ auth, params, response, session }: HttpContext) {
    const canViewAll = await canViewProductBookings(auth.user!, 'report.transfer.view')
    const booking = await visibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      return response.notFound()
    }
    if (
      !(await canPollProductCancel(auth.user!, booking, 'service.transfer', 'report.transfer.view'))
    ) {
      session.flash('error', 'You cannot poll cancel status for this booking.')
      return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
    }
    await transfers.pollCancel(booking)
    return response.redirect().toPath(`/transfers/bookings/${booking.id}`)
  }

  async report({ auth, inertia }: HttpContext) {
    const query = TransferBooking.query().orderBy('id', 'desc').limit(100)
    if (!(await canViewProductBookings(auth.user!, 'report.transfer.view'))) {
      query.where('user_id', auth.user!.id)
    }
    const bookings = await query
    return inertia.render('travel/report', {
      product: 'Transfer',
      bookings: bookings.map((booking) => ({
        id: booking.id,
        reference: booking.checkoutReferenceId,
        status: booking.status,
        amount: formatPaise(coerceWalletPaise(booking.amountPaise)),
        href: `/transfers/bookings/${booking.id}`,
      })),
    })
  }
}
