import type { HttpContext } from '@adonisjs/core/http'
import ActivityLog from '#models/activity_log'

type LogInput = {
  userId: number | null
  action: string
  description: string
  meta?: Record<string, unknown>
  request?: HttpContext['request']
  ctx?: HttpContext
}

export default class ActivityLogService {
  static async log(input: LogInput) {
    const request = input.request ?? input.ctx?.request
    await ActivityLog.create({
      userId: input.userId,
      action: input.action,
      description: input.description.slice(0, 255),
      ipAddress: request?.ip() ?? null,
      userAgent: request?.header('user-agent')?.slice(0, 512) ?? null,
      meta: input.meta ?? null,
    })
  }
}
