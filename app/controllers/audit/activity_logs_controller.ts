import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import ActivityLog from '#models/activity_log'
import { ACTIVITY_LOG_PAGE_SIZE } from '#constants/members/members_pagination'

export default class ActivityLogsController {
  async index({ inertia, request }: HttpContext) {
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const action = String(request.input('action', '')).trim()
    const period = String(request.input('period', '7d')).trim()
    const userQuery = String(request.input('user', '')).trim()

    const query = ActivityLog.query()
      .preload('user', (userQueryBuilder) => {
        userQueryBuilder.select('id', 'email', 'fullName')
      })
      .orderBy('created_at', 'desc')

    if (action) {
      query.where('action', action)
    }

    const since = this.periodStart(period)
    if (since) {
      query.where('created_at', '>=', since.toSQL()!)
    }

    if (userQuery) {
      query.whereHas('user', (builder) => {
        builder.whereILike('email', `%${userQuery}%`).orWhereILike('full_name', `%${userQuery}%`)
      })
    }

    const logs = await query.paginate(page, ACTIVITY_LOG_PAGE_SIZE)

    return inertia.render('audit/activity_logs/index', {
      filters: { action, period, user: userQuery },
      logs: {
        data: logs.all().map((log) => ({
          id: log.id,
          action: log.action,
          description: log.description,
          createdAt: log.createdAt.toISO(),
          actorName: log.user?.fullName ?? log.user?.email ?? 'System',
          actorEmail: log.user?.email ?? null,
        })),
        meta: logs.getMeta(),
      },
    })
  }

  private periodStart(period: string) {
    if (period === '24h') return DateTime.now().minus({ hours: 24 })
    if (period === '7d') return DateTime.now().minus({ days: 7 })
    if (period === '30d') return DateTime.now().minus({ days: 30 })
    if (period === 'all') return null
    return DateTime.now().minus({ days: 7 })
  }
}
