import type { HttpContext } from '@adonisjs/core/http'
import { ActivityActions } from '#constants/activity/activity_actions'
import { TOTP_CHALLENGE_USER_ID_KEY } from '#constants/auth/auth_flow'
import ActivityLogService from '#services/activity/activity_log_service'
import UserSessionService from '#services/auth/user_session_service'
import type User from '#models/user'

export const LOCKED_LOGIN_MESSAGE = 'This account has been locked. Contact your administrator.'
export const DEACTIVATED_LOGIN_MESSAGE =
  'This account has been deactivated. Contact your administrator.'
export const ACTIVATION_REQUIRED_MESSAGE =
  'Activate your account using the link sent to your email and mobile.'

export function rejectLoginBlocked(user: User, ctx: HttpContext) {
  ctx.session.flash('error', user.isLocked ? LOCKED_LOGIN_MESSAGE : DEACTIVATED_LOGIN_MESSAGE)
  return ctx.response.redirect().back()
}

export function rejectLoginPendingActivation(user: User, ctx: HttpContext) {
  if (!user.mustChangePassword) {
    return null
  }

  ctx.session.flash('error', ACTIVATION_REQUIRED_MESSAGE)
  return ctx.response.redirect().back()
}

export async function finishAuthenticatedLogin(
  ctx: HttpContext,
  user: User,
  description = 'Signed in'
) {
  await ctx.auth.use('web').login(user)
  await UserSessionService.registerLogin(ctx, user.id)

  await ActivityLogService.log({
    userId: user.id,
    action: ActivityActions.login,
    description,
    ctx,
  })

  return ctx.response.redirect().toPath('/dashboard')
}

export async function completeAuthenticatedLogin(
  ctx: HttpContext,
  user: User,
  description = 'Signed in'
) {
  if (user.isTwoFactorEnabled) {
    ctx.session.put(TOTP_CHALLENGE_USER_ID_KEY, user.id)
    return ctx.response.redirect().toPath('/login/totp-challenge')
  }

  return finishAuthenticatedLogin(ctx, user, description)
}
