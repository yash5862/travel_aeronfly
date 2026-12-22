import type { HttpContext } from '@adonisjs/core/http'
import FlightBooking from '#models/flight_booking'
import AccountTransaction from '#models/account_transaction'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { formatPaise } from '#helpers/money/paise'
import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { canViewAllBookings } from '#helpers/auth/booking_visibility'
import { DateTime } from 'luxon'
import { permissions } from '#start/permissions'
import { listTravelServiceStates } from '#helpers/travel/service_availability'
import { TRAVEL_SERVICE_DISABLE_PRESETS } from '#constants/system/system_setting_keys'

export default class PagesController {
  async dashboard({ auth, inertia }: HttpContext) {
    const user = auth.user!
    const account = await WalletLedgerService.getOrCreate(user.id)
    const start = DateTime.now().startOf('day').toSQL()
    const staffView = await canViewAllBookings(user)

    const bookingsTodayQuery = FlightBooking.query().where('created_at', '>=', start!)
    const awaitingQuery = FlightBooking.query().where('status', FlightBookingStatus.awaiting)
    if (!staffView) {
      bookingsTodayQuery.where('user_id', user.id)
      awaitingQuery.where('user_id', user.id)
    }

    const bookingsToday = await bookingsTodayQuery.count('* as total')
    const awaiting = await awaitingQuery.count('* as total')
    const debitRows = await AccountTransaction.query()
      .where('from_user_id', user.id)
      .where('type', 'debit')
      .where('channel', 'travel')
    const debitPaise = debitRows.reduce((sum, row) => sum + coerceWalletPaise(row.amount), 0)
    const access = await permissions.createAccessFor(user)
    const canViewSettings = access.allows('admin:systemSettings.view')
    const payload: Record<string, unknown> = {
      bookingsToday: Number(bookingsToday[0]?.$extras.total ?? 0),
      awaitingTicket: Number(awaiting[0]?.$extras.total ?? 0),
      walletDebitsLabel: formatPaise(debitPaise),
      walletBalanceLabel: formatPaise(walletSpendablePaise(account)),
    }

    if (canViewSettings) {
      payload.travelServicesOverview = {
        services: await listTravelServiceStates(),
        canUpdate: access.allows('admin:systemSettings.update'),
        presets: [...TRAVEL_SERVICE_DISABLE_PRESETS],
      }
    }

    return inertia.render('dashboard/home', payload)
  }

  async bookings({ auth, inertia }: HttpContext) {
    const user = auth.user!
    const query = FlightBooking.query().preload('flightSearch').orderBy('id', 'desc').limit(100)
    if (!(await canViewAllBookings(user))) {
      query.where('user_id', user.id)
    }

    const bookings = await query
    return inertia.render('bookings/index', {
      bookings: bookings.map((booking) => ({
        id: booking.id,
        reference: booking.checkoutReferenceId,
        route: `${booking.flightSearch.origin}-${booking.flightSearch.destination}`,
        status: booking.status,
        amount: formatPaise(coerceWalletPaise(booking.amountPaise)),
      })),
    })
  }
}
