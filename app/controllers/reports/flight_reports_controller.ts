import type { HttpContext } from '@adonisjs/core/http'
import { flightReportFilterValidator } from '#validators/reports/flight_report'
import {
  flightReportCsv,
  listFlightReportRows,
  normalizeFlightReportFilters,
} from '#services/reports/flight_report_service'
import { permissions } from '#start/permissions'

export default class FlightReportsController {
  async index({ auth, inertia, request }: HttpContext) {
    const user = auth.user!
    const filters = await this.readFilters(request)
    const rows = await listFlightReportRows(user, filters)
    const access = await permissions.createAccessFor(user)

    return inertia.render('reports/flights', {
      filters: {
        status: filters.status ?? '',
        dateFrom: filters.dateFrom ?? '',
        dateTo: filters.dateTo ?? '',
        reference: filters.reference ?? '',
      },
      canExport: access.allows('report.flight.export'),
      bookings: rows.map((row) => ({
        id: row.id,
        reference: row.reference,
        route: row.route,
        status: row.status,
        amount: row.amount,
        pnr: row.pnr,
        createdAt: row.createdAt,
      })),
    })
  }

  async export({ auth, request, response }: HttpContext) {
    const user = auth.user!
    const filters = await this.readFilters(request)
    const rows = await listFlightReportRows(user, filters)
    const csv = flightReportCsv(rows)

    response.header('Content-Type', 'text/csv; charset=utf-8')
    response.header('Content-Disposition', 'attachment; filename="flight-report.csv"')
    return response.send(csv)
  }

  private async readFilters(request: HttpContext['request']) {
    const qs = request.qs()
    const payload = await request.validateUsing(flightReportFilterValidator, {
      data: {
        status: emptyToUndefined(qs.status),
        dateFrom: emptyToUndefined(qs.dateFrom),
        dateTo: emptyToUndefined(qs.dateTo),
        reference: emptyToUndefined(qs.reference),
      },
    })
    return normalizeFlightReportFilters(payload)
  }
}

function emptyToUndefined(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}
