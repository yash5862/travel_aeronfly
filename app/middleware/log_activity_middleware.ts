import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { ActivityActions } from '#constants/activity/activity_actions'
import ActivityLogService from '#services/activity/activity_log_service'

/**
 * Logs authenticated page visits (GET requests that render Inertia pages).
 * Skips API endpoints, assets, and non-GET requests.
 */
export default class LogActivityMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    await next()

    if (ctx.request.method() !== 'GET') return
    if (!ctx.auth?.user) return

    const url = ctx.request.url(true)
    if (url.startsWith('/api/') || url.startsWith('/uploads/') || url.endsWith('.json')) return

    const routeName = ctx.route?.name
    const label = routeName ?? url

    await ActivityLogService.log({
      userId: ctx.auth.user.id,
      action: ActivityActions.pageVisit,
      description: `Viewed ${label}`,
      meta: { route: routeName ?? null, url },
      ctx,
    })
  }
}
