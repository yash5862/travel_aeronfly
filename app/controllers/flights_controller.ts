import type { HttpContext } from '@adonisjs/core/http'
import FlightSearch from '#models/flight_search'
import FlightQuote from '#models/flight_quote'
import FlightBooking from '#models/flight_booking'
import FlightSearchService from '#services/flights/flight_search_service'
import FlightCheckoutService from '#services/flights/flight_checkout_service'
import FlightReconcileService from '#services/flights/flight_reconcile_service'
import FlightCancelService from '#services/flights/flight_cancel_service'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { publicFlightSearchSupplier } from '#helpers/aeronfly/public_supplier'
import { flightQuoteValidator, flightSearchValidator } from '#validators/flights/search'
import { airportSuggestValidator } from '#validators/flights/airports'
import { searchAirports } from '#helpers/flights/airport_catalog'
import { travelSearchDates } from '#helpers/travel/search_dates'
import { flightCheckoutValidator } from '#validators/flights/checkout'
import { flightCancelValidator } from '#validators/flights/cancel'
import { formatPaise } from '#helpers/money/paise'
import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import WalletError from '#exceptions/wallet_error'
import {
  canCancelBooking,
  canPollCancelStatus,
  canReconcileBooking,
  canViewAllBookings,
} from '#helpers/auth/booking_visibility'
import { FlightBookingStatus } from '#constants/flights/booking_status'

const searches = new FlightSearchService()
const checkouts = new FlightCheckoutService()
const reconciles = new FlightReconcileService()
const cancels = new FlightCancelService()

function bookingPassengers(value: unknown) {
  if (!Array.isArray(value)) {
    return []
  }
  return value.map((row, index) => {
    const passenger =
      row && typeof row === 'object' && !Array.isArray(row) ? (row as Record<string, unknown>) : {}
    const title = typeof passenger.title === 'string' ? passenger.title : ''
    const fname = typeof passenger.fname === 'string' ? passenger.fname : ''
    const lname = typeof passenger.lname === 'string' ? passenger.lname : ''
    return {
      id: index + 1,
      name: `${title} ${fname} ${lname}`.replace(/\s+/g, ' ').trim() || `Passenger ${index + 1}`,
      type: typeof passenger.passengerType === 'string' ? passenger.passengerType : '',
      ticket: typeof passenger.ticket === 'string' ? passenger.ticket : null,
    }
  })
}

async function loadVisibleBooking(userId: number, bookingId: string, canViewAll: boolean) {
  const booking = await FlightBooking.query().where('id', bookingId).preload('flightSearch').first()
  if (!booking) {
    return null
  }
  if (booking.userId !== userId && !canViewAll) {
    return null
  }
  return booking
}

export default class FlightsController {
  async index({ inertia }: HttpContext) {
    return inertia.render('flights/search', {
      supplier: await publicFlightSearchSupplier(),
      defaults: travelSearchDates(),
    })
  }

  async airports({ request, response }: HttpContext) {
    const { q } = await request.validateUsing(airportSuggestValidator)
    return response.ok({
      airports: searchAirports(q ?? '').map((airport) => ({
        iata: airport.iata,
        city: airport.city,
        name: airport.name,
        country: airport.country,
      })),
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const payload = await request.validateUsing(flightSearchValidator)
    try {
      const search = await searches.search(auth.user!.id, payload)
      return response.redirect().toPath(`/flights/searches/${search.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Search failed.')
      return response.redirect().back()
    }
  }

  async show({ auth, inertia, params, response }: HttpContext) {
    const search = await FlightSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    return inertia.render('flights/results', {
      search: {
        id: search.id,
        origin: search.origin,
        destination: search.destination,
        departureDate: search.departureDate,
        returnDate: search.returnDate,
        journeyType: search.journeyType,
        status: search.status,
        errorMessage: search.errorMessage,
        results: (search.resultsJson ?? []).map((row) => ({
          ...row,
          fareLabel: row.totalPaise === null ? 'Fare unavailable' : formatPaise(row.totalPaise),
        })),
      },
    })
  }

  async quote({ auth, inertia, params, request, response, session }: HttpContext) {
    const search = await FlightSearch.find(params.id)
    if (!search || search.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const { token } = await request.validateUsing(flightQuoteValidator)
    try {
      const quote = await searches.quote(auth.user!.id, search, token)
      return response.redirect().toPath(`/flights/quotes/${quote.id}`)
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Fare quote failed.')
      return response.redirect().back()
    }
  }

  async showQuote({ auth, inertia, params, response }: HttpContext) {
    const quote = await FlightQuote.query().where('id', params.id).preload('flightSearch').first()
    if (!quote || quote.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const account = await WalletLedgerService.getOrCreate(auth.user!.id)
    const booking = await FlightBooking.findBy('flight_quote_id', quote.id)
    const rules = quote.fareRulesJson as { text?: string } | null
    return inertia.render('flights/quote', {
      quote: {
        id: quote.id,
        status: quote.status,
        priceChanged: quote.priceChanged,
        fareLabel: quote.quotedPaise === null ? 'Fare unavailable' : formatPaise(quote.quotedPaise),
        errorMessage: quote.errorMessage,
        fareRules: rules?.text ?? '',
        origin: quote.flightSearch.origin,
        destination: quote.flightSearch.destination,
        departureDate: quote.flightSearch.departureDate,
        adults: quote.flightSearch.adults,
        children: quote.flightSearch.children,
        infants: quote.flightSearch.infants,
        passportRequired: quote.passportRequiredAtBook || quote.passportRequiredAtTicket,
        spendableLabel: formatPaise(walletSpendablePaise(account)),
        bookingId: booking?.id ?? null,
      },
    })
  }

  async checkout({ auth, inertia, params, request, response, session }: HttpContext) {
    const quote = await FlightQuote.query().where('id', params.id).preload('flightSearch').first()
    if (!quote || quote.userId !== auth.user!.id) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const payload = await request.validateUsing(flightCheckoutValidator)
    try {
      const booking = await checkouts.checkout(auth.user!.id, quote, payload)
      return response.redirect().toPath(`/bookings/${booking.id}`)
    } catch (error) {
      session.flash(
        'error',
        error instanceof WalletError || error instanceof Error ? error.message : 'Checkout failed.'
      )
      return response.redirect().back()
    }
  }

  async showBooking({ auth, inertia, params, response }: HttpContext) {
    const canViewAll = await canViewAllBookings(auth.user!)
    const booking = await loadVisibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    return inertia.render('bookings/show', {
      booking: {
        id: booking.id,
        status: booking.status,
        reference: booking.checkoutReferenceId,
        pnr: booking.pnr,
        vendorBookingId: booking.vendorBookingId,
        fareLabel: formatPaise(coerceWalletPaise(booking.amountPaise)),
        errorMessage: booking.errorMessage,
        origin: booking.flightSearch.origin,
        destination: booking.flightSearch.destination,
        departureDate: booking.flightSearch.departureDate,
        debitTransactionId: booking.debitTransactionId,
        refundTransactionId: booking.refundTransactionId,
        cancellationChargesLabel:
          booking.cancellationChargesPaise === null
            ? null
            : formatPaise(coerceWalletPaise(booking.cancellationChargesPaise)),
        quotedRefundLabel:
          booking.quotedRefundPaise === null
            ? null
            : formatPaise(coerceWalletPaise(booking.quotedRefundPaise)),
        confirmedRefundLabel:
          booking.confirmedRefundPaise === null
            ? null
            : formatPaise(coerceWalletPaise(booking.confirmedRefundPaise)),
        cancelRequestId: booking.cancelRequestId,
        passengers: bookingPassengers(booking.passengersJson),
        canReconcile: await canReconcileBooking(auth.user!, booking),
        canCancel: await canCancelBooking(auth.user!, booking),
        canPollCancel: await canPollCancelStatus(auth.user!, booking),
      },
    })
  }

  async reconcileBooking({ auth, inertia, params, response, session }: HttpContext) {
    const canViewAll = await canViewAllBookings(auth.user!)
    const booking = await loadVisibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    if (!(await canReconcileBooking(auth.user!, booking))) {
      if (booking.status !== FlightBookingStatus.awaiting) {
        session.flash('error', 'Only awaiting bookings can be reconciled.')
        return response.redirect().toPath(`/bookings/${booking.id}`)
      }
      session.flash('error', 'You cannot reconcile this booking.')
      return response.redirect().toPath(`/bookings/${booking.id}`)
    }

    const updated = await reconciles.reconcile(booking)
    if (updated.status === FlightBookingStatus.ticketed) {
      session.flash('success', 'Reconcile proved the ticket. The wallet debit stays.')
    } else if (updated.status === FlightBookingStatus.failed) {
      session.flash(
        'success',
        'Reconcile proved the ticket was not issued. The original debit was refunded.'
      )
    } else {
      session.flash(
        'error',
        updated.errorMessage ?? 'Reconcile could not prove the ticket. The booking stays awaiting.'
      )
    }
    return response.redirect().toPath(`/bookings/${booking.id}`)
  }

  async cancellationCharges({ auth, inertia, params, response, session }: HttpContext) {
    const canViewAll = await canViewAllBookings(auth.user!)
    const booking = await loadVisibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    if (!(await canCancelBooking(auth.user!, booking))) {
      if (booking.status !== FlightBookingStatus.ticketed) {
        session.flash('error', 'Only ticketed bookings can request cancellation charges.')
        return response.redirect().toPath(`/bookings/${booking.id}`)
      }
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/bookings/${booking.id}`)
    }

    const updated = await cancels.quoteCharges(booking, auth.user!.id)
    if (updated.quotedRefundPaise !== null || updated.cancellationChargesPaise !== null) {
      session.flash(
        'success',
        'Cancellation charges were quoted. The quote is not a wallet credit.'
      )
    } else {
      session.flash(
        'error',
        updated.errorMessage ?? 'Cancellation charges could not be quoted. The wallet debit stays.'
      )
    }
    return response.redirect().toPath(`/bookings/${booking.id}`)
  }

  async cancelBooking({ auth, inertia, params, request, response, session }: HttpContext) {
    const canViewAll = await canViewAllBookings(auth.user!)
    const booking = await loadVisibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    if (!(await canCancelBooking(auth.user!, booking))) {
      if (booking.status !== FlightBookingStatus.ticketed) {
        session.flash('error', 'Only ticketed bookings can be cancelled.')
        return response.redirect().toPath(`/bookings/${booking.id}`)
      }
      session.flash('error', 'You cannot cancel this booking.')
      return response.redirect().toPath(`/bookings/${booking.id}`)
    }

    const payload = await request.validateUsing(flightCancelValidator)
    const updated = await cancels.cancel(booking, auth.user!.id, payload)
    if (updated.status === FlightBookingStatus.cancelPending) {
      session.flash(
        'success',
        'Cancel was accepted. The wallet debit stays until the vendor confirms a refund amount.'
      )
    } else {
      session.flash(
        'error',
        updated.errorMessage ?? 'Cancel was not accepted. The booking stays ticketed.'
      )
    }
    return response.redirect().toPath(`/bookings/${booking.id}`)
  }

  async cancelStatus({ auth, inertia, params, response, session }: HttpContext) {
    const canViewAll = await canViewAllBookings(auth.user!)
    const booking = await loadVisibleBooking(auth.user!.id, params.id, canViewAll)
    if (!booking) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    if (!(await canPollCancelStatus(auth.user!, booking))) {
      if (booking.status !== FlightBookingStatus.cancelPending) {
        session.flash('error', 'Only cancel-pending bookings can poll cancel status.')
        return response.redirect().toPath(`/bookings/${booking.id}`)
      }
      session.flash('error', 'You cannot poll cancel status for this booking.')
      return response.redirect().toPath(`/bookings/${booking.id}`)
    }

    const updated = await cancels.pollStatus(booking, auth.user!.id)
    if (updated.status === FlightBookingStatus.cancelled) {
      session.flash(
        'success',
        'The vendor confirmed a refund amount. The confirmed paise were credited.'
      )
    } else {
      session.flash(
        'error',
        updated.errorMessage ??
          'The vendor has not confirmed a refund amount. The wallet debit stays.'
      )
    }
    return response.redirect().toPath(`/bookings/${booking.id}`)
  }
}
