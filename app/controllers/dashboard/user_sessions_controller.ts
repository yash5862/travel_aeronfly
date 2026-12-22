import type { HttpContext } from '@adonisjs/core/http'
import { ACTIVE_SESSION_ID_KEY } from '#constants/auth/user_session'
import { deviceDisplayFromUserAgent } from '#helpers/http/device_label'
import { sessionMaxAgeLabel } from '#helpers/session/session_display'
import UserSessionService from '#services/auth/user_session_service'
import type UserSession from '#models/user_session'

function serializeSession(session: UserSession, currentSessionId: number | undefined) {
  const fallback = deviceDisplayFromUserAgent(session.userAgent, session.deviceLabel)
  const deviceLabel =
    session.deviceLabel ??
    (session.browserName && session.osName
      ? `${session.browserName} on ${session.osName}`
      : fallback.label)

  return {
    id: session.id,
    deviceLabel,
    ipAddress: session.ipv4 ?? session.ipv6,
    lastActiveAt: session.lastActiveAt.toISO()!,
    createdAt: session.createdAt.toISO()!,
    isCurrent: currentSessionId !== undefined && session.id === currentSessionId,
  }
}

export default class UserSessionsController {
  async show(ctx: HttpContext) {
    const { auth, inertia, session } = ctx
    const user = auth.getUserOrFail()
    const currentSessionId = session.get(ACTIVE_SESSION_ID_KEY) as number | undefined

    await UserSessionService.touchCurrent(ctx, user.id, { force: true })
    const rows = await UserSessionService.listActiveForUser(user.id)

    return inertia.render('dashboard/profile_sessions', {
      sessions: rows.map((row) => serializeSession(row, currentSessionId)),
      tracksCurrentDevice: currentSessionId !== undefined,
      sessionMaxAgeLabel: sessionMaxAgeLabel(),
    })
  }

  async destroy({ auth, params, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const sessionId = Number(params.id)
    const currentSessionId = session.get(ACTIVE_SESSION_ID_KEY) as number | undefined

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      session.flash('error', 'Invalid session.')
      return response.redirect().toPath('/dashboard/profile/sessions')
    }

    if (currentSessionId === sessionId) {
      session.flash(
        'error',
        'You cannot sign out your current device from here. Use Sign out in the menu instead.'
      )
      return response.redirect().toPath('/dashboard/profile/sessions')
    }

    const revoked = await UserSessionService.revokeById(sessionId, user.id)
    if (!revoked) {
      session.flash('error', 'Session not found or already signed out.')
      return response.redirect().toPath('/dashboard/profile/sessions')
    }

    session.flash('success', 'Device signed out successfully.')
    return response.redirect().toPath('/dashboard/profile/sessions')
  }

  async destroyOthers(ctx: HttpContext) {
    const { auth, response, session } = ctx
    const user = auth.getUserOrFail()

    const count = await UserSessionService.revokeAllExceptCurrent(ctx, user.id)
    session.flash(
      'success',
      count === 0
        ? 'No other active sessions to sign out.'
        : `Signed out ${count} other device${count === 1 ? '' : 's'}.`
    )
    return response.redirect().toPath('/dashboard/profile/sessions')
  }
}
