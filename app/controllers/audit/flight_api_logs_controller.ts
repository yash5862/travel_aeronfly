import type { HttpContext } from '@adonisjs/core/http'
import AeronflyApiLog from '#models/aeronfly_api_log'
import { FLIGHT_API_LOG_PAGE_SIZE } from '#constants/members/members_pagination'

export default class FlightApiLogsController {
  async index({ inertia, request }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const logs = await AeronflyApiLog.query()
      .orderBy('id', 'desc')
      .paginate(page, FLIGHT_API_LOG_PAGE_SIZE)
    return inertia.render('audit/flight_api_logs', {
      logs: {
        data: logs.all().map((log) => ({
          id: log.id,
          endpoint: log.endpoint,
          clientReferenceId: log.clientReferenceId,
          traceId: log.traceId,
          httpStatus: log.httpStatus,
          durationMs: log.durationMs,
          outcome: log.outcome,
          createdAt: log.createdAt.toISO(),
        })),
        meta: logs.getMeta(),
      },
    })
  }
}
