import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import {
  ACTIVE_SESSION_ID_KEY,
  REVOKED_SESSION_RETENTION_DAYS,
  SESSION_TOUCH_INTERVAL_MINUTES,
} from '#constants/auth/user_session'
import { parseUserAgentMeta } from '#helpers/http/device_label'
import { sessionMaxInactiveDuration } from '#helpers/session/session_max_age'
import UserSession from '#models/user_session'

function splitIp(ip: string | undefined) {
  if (!ip) {
    return { ipv4: null as string | null, ipv6: null as string | null }
  }
  if (ip.includes(':')) {
    return { ipv4: null, ipv6: ip.slice(0, 45) }
  }
  return { ipv4: ip.slice(0, 15), ipv6: null }
}

export default class UserSessionService {
  static async cleanupExpiredSessions() {
    const inactiveCutoff = DateTime.now().minus(sessionMaxInactiveDuration())
    const purgeCutoff = DateTime.now().minus({ days: REVOKED_SESSION_RETENTION_DAYS })

    const staleSessions = await UserSession.query()
      .whereNull('revoked_at')
      .where('last_active_at', '<', inactiveCutoff.toSQL()!)

    for (const session of staleSessions) {
      session.revokedAt = DateTime.now()
      await session.save()
    }

    await UserSession.query()
      .whereNotNull('revoked_at')
      .where('revoked_at', '<', purgeCutoff.toSQL()!)
      .delete()
  }

  static applyClientMeta(record: UserSession, ctx: HttpContext) {
    const userAgent = ctx.request.header('user-agent') ?? null
    const meta = parseUserAgentMeta(userAgent)
    const ips = splitIp(ctx.request.ip())

    record.ipv4 = ips.ipv4
    record.ipv6 = ips.ipv6
    record.userAgent = userAgent
    record.browserName = meta.browserName
    record.browserVersion = meta.browserVersion
    record.osName = meta.osName
    record.osVersion = meta.osVersion
    record.deviceType = meta.deviceType
    record.deviceLabel = meta.deviceLabel
  }

  static async registerLogin(ctx: HttpContext, userId: number) {
    await this.cleanupExpiredSessions()

    const record = new UserSession()
    record.userId = userId
    record.lastActiveAt = DateTime.now()
    this.applyClientMeta(record, ctx)
    await record.save()

    ctx.session.put(ACTIVE_SESSION_ID_KEY, record.id)
    return record
  }

  static async touchCurrent(ctx: HttpContext, userId: number, options?: { force?: boolean }) {
    const sessionId = ctx.session.get(ACTIVE_SESSION_ID_KEY) as number | undefined
    if (!sessionId) {
      return this.registerLogin(ctx, userId)
    }

    const record = await UserSession.query()
      .where('id', sessionId)
      .where('user_id', userId)
      .whereNull('revoked_at')
      .first()

    if (!record) {
      return null
    }

    const minutes = Math.abs(record.lastActiveAt.diffNow('minutes').minutes)
    if (options?.force || minutes >= SESSION_TOUCH_INTERVAL_MINUTES) {
      record.lastActiveAt = DateTime.now()
      this.applyClientMeta(record, ctx)
      await record.save()
    }

    return record
  }

  static async listActiveForUser(userId: number) {
    await this.cleanupExpiredSessions()
    const inactiveCutoff = DateTime.now().minus(sessionMaxInactiveDuration())

    return UserSession.query()
      .where('user_id', userId)
      .whereNull('revoked_at')
      .where('last_active_at', '>=', inactiveCutoff.toSQL()!)
      .orderBy('last_active_at', 'desc')
  }

  static async revokeById(sessionId: number, userId: number) {
    const record = await UserSession.query()
      .where('id', sessionId)
      .where('user_id', userId)
      .whereNull('revoked_at')
      .first()

    if (!record) {
      return false
    }

    record.revokedAt = DateTime.now()
    await record.save()
    return true
  }

  static async revokeAllExceptCurrent(ctx: HttpContext, userId: number) {
    const currentSessionId = ctx.session.get(ACTIVE_SESSION_ID_KEY) as number | undefined
    const query = UserSession.query().where('user_id', userId).whereNull('revoked_at')
    if (currentSessionId) {
      query.whereNot('id', currentSessionId)
    }

    const sessions = await query
    const now = DateTime.now()
    for (const session of sessions) {
      session.revokedAt = now
      await session.save()
    }
    return sessions.length
  }

  static async revokeAllForUser(userId: number) {
    const sessions = await UserSession.query().where('user_id', userId).whereNull('revoked_at')
    const now = DateTime.now()
    for (const session of sessions) {
      session.revokedAt = now
      await session.save()
    }
  }

  static async revokeCurrent(ctx: HttpContext, userId: number) {
    const sessionId = ctx.session.get(ACTIVE_SESSION_ID_KEY) as number | undefined
    if (!sessionId) {
      return
    }
    await this.revokeById(sessionId, userId)
    ctx.session.forget(ACTIVE_SESSION_ID_KEY)
  }

  static async assertCurrentActive(ctx: HttpContext, userId: number) {
    const sessionId = ctx.session.get(ACTIVE_SESSION_ID_KEY) as number | undefined
    if (!sessionId) {
      return true
    }

    const record = await UserSession.query().where('id', sessionId).where('user_id', userId).first()

    return Boolean(record && record.revokedAt === null)
  }
}
