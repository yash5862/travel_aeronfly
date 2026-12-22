import { DateTime } from 'luxon'
import FlightBooking from '#models/flight_booking'
import type User from '#models/user'
import { canViewAllBookings } from '#helpers/auth/booking_visibility'
import { formatPaise, formatRupeesDecimal } from '#helpers/money/paise'
import { coerceWalletPaise } from '#helpers/wallet/paise'

export type FlightReportFilters = {
  status?: string
  dateFrom?: string
  dateTo?: string
  reference?: string
}

export type FlightReportRow = {
  id: number
  reference: string
  route: string
  status: string
  amount: string
  amountRupees: string
  pnr: string
  createdAt: string
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`
  }
  return value
}

function likeContains(value: string): string {
  return `%${value.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_')}%`
}

export async function listFlightReportRows(
  user: User,
  filters: FlightReportFilters
): Promise<FlightReportRow[]> {
  const query = FlightBooking.query().preload('flightSearch').orderBy('id', 'desc')

  if (!(await canViewAllBookings(user))) {
    query.where('user_id', user.id)
  }

  if (filters.status) {
    query.where('status', filters.status)
  }

  if (filters.reference) {
    query.where('checkout_reference_id', 'like', likeContains(filters.reference))
  }

  if (filters.dateFrom) {
    const start = DateTime.fromISO(filters.dateFrom, { zone: 'Asia/Kolkata' }).startOf('day')
    if (start.isValid) {
      query.where('created_at', '>=', start.toUTC().toSQL()!)
    }
  }

  if (filters.dateTo) {
    const end = DateTime.fromISO(filters.dateTo, { zone: 'Asia/Kolkata' }).endOf('day')
    if (end.isValid) {
      query.where('created_at', '<=', end.toUTC().toSQL()!)
    }
  }

  const bookings = await query
  return bookings.map((booking) => {
    const amountPaise = coerceWalletPaise(booking.amountPaise)
    const origin = booking.flightSearch?.origin ?? ''
    const destination = booking.flightSearch?.destination ?? ''
    return {
      id: booking.id,
      reference: booking.checkoutReferenceId,
      route: origin && destination ? `${origin}-${destination}` : '',
      status: booking.status,
      amount: formatPaise(amountPaise),
      amountRupees: formatRupeesDecimal(amountPaise),
      pnr: booking.pnr ?? '',
      createdAt: booking.createdAt.toISO() ?? '',
    }
  })
}

export function flightReportCsv(rows: FlightReportRow[]): string {
  const header = ['reference', 'route', 'status', 'amount', 'pnr', 'createdAt']
  const lines = [
    header.join(','),
    ...rows.map((row) =>
      [row.reference, row.route, row.status, row.amountRupees, row.pnr, row.createdAt]
        .map(csvCell)
        .join(',')
    ),
  ]
  return `${lines.join('\n')}\n`
}

export function normalizeFlightReportFilters(input: {
  status?: string
  dateFrom?: string
  dateTo?: string
  reference?: string
}): FlightReportFilters {
  return {
    status: input.status || undefined,
    dateFrom: input.dateFrom || undefined,
    dateTo: input.dateTo || undefined,
    reference: input.reference || undefined,
  }
}
