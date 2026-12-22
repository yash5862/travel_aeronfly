import User from '#models/user'
import { loginValidator } from '#validators/auth/login'
import { totpChallengeValidator } from '#validators/auth/password_reset'
import { ActivityActions } from '#constants/activity/activity_actions'
import { TOTP_CHALLENGE_USER_ID_KEY } from '#constants/auth/auth_flow'
import ActivityLogService from '#services/activity/activity_log_service'
import UserSessionService from '#services/auth/user_session_service'
import {
  completeAuthenticatedLogin,
  finishAuthenticatedLogin,
  rejectLoginBlocked,
  rejectLoginPendingActivation,
} from '#helpers/auth/auth_login'
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionController {
  async create({ inertia }: HttpContext) {
    return inertia.render('auth/login', {})
  }

  async store(ctx: HttpContext) {
    const { request, response, session } = ctx
    const { login, password } = await request.validateUsing(loginValidator)

    let user: User
    try {
      user = await User.verifyCredentials(login, password)
    } catch {
      await ActivityLogService.log({
        userId: null,
        action: ActivityActions.loginFailed,
        description: `Failed login attempt for ${login}`,
        ctx,
      })
      session.flash('error', 'Invalid email, mobile, or password.')
      return response.redirect().back()
    }

    if (user.isLoginBlocked) {
      return rejectLoginBlocked(user, ctx)
    }

    const pending = rejectLoginPendingActivation(user, ctx)
    if (pending) {
      return pending
    }

    return completeAuthenticatedLogin(ctx, user, 'Signed in')
  }

  async totpChallenge({ inertia, session, response }: HttpContext) {
    const userId = session.get(TOTP_CHALLENGE_USER_ID_KEY)
    if (!userId) {
      return response.redirect().toPath('/login')
    }

    return inertia.render('auth/totp_challenge', {})
  }

  async verifyTotp(ctx: HttpContext) {
    const { request, response, session } = ctx
    const userId = session.get(TOTP_CHALLENGE_USER_ID_KEY)
    if (!userId) {
      session.flash('error', 'Session expired. Please log in again.')
      return response.redirect().toPath('/login')
    }

    const { code } = await request.validateUsing(totpChallengeValidator)
    const user = await User.findOrFail(userId)

    if (user.isLoginBlocked) {
      session.forget(TOTP_CHALLENGE_USER_ID_KEY)
      return rejectLoginBlocked(user, ctx)
    }

    try {
      if (code.includes('-')) {
        await user.verifyRecoveryCode(code)
      } else {
        await user.verifyTotpForLogin(code)
      }
    } catch {
      session.flash('error', 'Invalid code. Please try again.')
      return response.redirect().back()
    }

    session.forget(TOTP_CHALLENGE_USER_ID_KEY)
    return finishAuthenticatedLogin(ctx, user, 'Signed in (2FA verified)')
  }

  async destroy(ctx: HttpContext) {
    const { auth, response, session } = ctx
    const userId = auth.user?.id
    if (userId) {
      await UserSessionService.revokeCurrent(ctx, userId)
      await ActivityLogService.log({
        userId,
        action: ActivityActions.logout,
        description: 'Signed out',
        ctx,
      })
    }
    await auth.use('web').logout()
    session.flash('success', 'You have been logged out.')
    return response.redirect().toPath('/login')
  }
}
