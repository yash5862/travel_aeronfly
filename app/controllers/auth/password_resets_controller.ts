import type { HttpContext } from '@adonisjs/core/http'
import { errors as vineErrors } from '@vinejs/vine'
import { ActivityActions } from '#constants/activity/activity_actions'
import {
  PASSWORD_RESET_EMAIL_VERIFIED_KEY,
  PASSWORD_RESET_PHONE_VERIFIED_KEY,
  PASSWORD_RESET_USER_ID_KEY,
} from '#constants/auth/auth_flow'
import { findUserByLogin, maskEmail, maskPhone } from '#helpers/auth/find_user_by_login'
import { rejectLoginBlocked } from '#helpers/auth/auth_login'
import ActivityLogService from '#services/activity/activity_log_service'
import UserSessionService from '#services/auth/user_session_service'
import VerificationCodeService from '#services/auth/verification_code_service'
import User from '#models/user'
import {
  emailCodeValidator,
  loginIdentifierValidator,
  phoneCodeValidator,
  resetPasswordValidator,
} from '#validators/auth/password_reset'

export default class PasswordResetsController {
  private clearResetSession(session: HttpContext['session']) {
    session.forget(PASSWORD_RESET_USER_ID_KEY)
    session.forget(PASSWORD_RESET_EMAIL_VERIFIED_KEY)
    session.forget(PASSWORD_RESET_PHONE_VERIFIED_KEY)
  }

  private async verificationResendProps(user: User, channel: 'email' | 'phone') {
    const codeSentAt = await VerificationCodeService.lastIssuedAt(user, channel)
    return {
      codeSentAt: codeSentAt?.toISO() ?? null,
      resendCooldownSeconds: VerificationCodeService.resendCooldownRemaining(codeSentAt),
      codeAlreadySent: codeSentAt !== null,
    }
  }

  private async loadResetUser(session: HttpContext['session']) {
    const userId = session.get(PASSWORD_RESET_USER_ID_KEY)
    if (!userId) {
      return null
    }

    return User.find(userId)
  }

  private async issueDualResetCodes(user: User) {
    await VerificationCodeService.issue(user, 'email')

    if (!user.phone) {
      throw new Error('No mobile number is registered for this account.')
    }

    await VerificationCodeService.issue(user, 'phone')
  }

  async create({ inertia }: HttpContext) {
    return inertia.render('auth/forgot_password', {})
  }

  async store({ request, response, session }: HttpContext) {
    const { login } = await request.validateUsing(loginIdentifierValidator)
    const user = await findUserByLogin(login)

    if (!user) {
      session.flash('error', 'No account found for that email or mobile number.')
      return response.redirect().back()
    }

    if (user.isLoginBlocked) {
      return rejectLoginBlocked(user, { session, response } as HttpContext)
    }

    if (!user.phone) {
      session.flash('error', 'Password reset requires a registered mobile number. Contact support.')
      return response.redirect().back()
    }

    try {
      await this.issueDualResetCodes(user)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not start password reset.'
      session.flash('error', message)
      return response.redirect().back()
    }

    session.put(PASSWORD_RESET_USER_ID_KEY, user.id)
    session.put(PASSWORD_RESET_EMAIL_VERIFIED_KEY, false)
    session.put(PASSWORD_RESET_PHONE_VERIFIED_KEY, false)
    session.flash('success', 'Verification codes sent to your email and mobile.')

    return response.redirect().toPath('/forgot-password/verify')
  }

  async verify({ inertia, session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user) {
      return response.redirect().toPath('/forgot-password')
    }

    const emailVerified = session.get(PASSWORD_RESET_EMAIL_VERIFIED_KEY) === true
    const phoneVerified = session.get(PASSWORD_RESET_PHONE_VERIFIED_KEY) === true

    if (emailVerified && phoneVerified) {
      return response.redirect().toPath('/reset-password')
    }

    const [emailProps, phoneProps] = await Promise.all([
      this.verificationResendProps(user, 'email'),
      this.verificationResendProps(user, 'phone'),
    ])

    return inertia.render('auth/forgot_password_verify', {
      maskedEmail: maskEmail(user.email),
      maskedPhone: user.phone ? maskPhone(user.phone) : '—',
      emailVerified,
      phoneVerified,
      emailResend: emailProps,
      phoneResend: phoneProps,
    })
  }

  async resendEmail({ session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user) {
      session.flash('error', 'Session expired. Please start again.')
      return response.redirect().toPath('/forgot-password')
    }

    try {
      await VerificationCodeService.issue(user, 'email')
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Could not resend the code.')
      return response.redirect().back()
    }

    session.flash('success', 'Email verification code resent.')
    return response.redirect().back()
  }

  async resendPhone({ session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user || !user.phone) {
      session.flash('error', 'Session expired. Please start again.')
      return response.redirect().toPath('/forgot-password')
    }

    try {
      await VerificationCodeService.issue(user, 'phone')
    } catch (error) {
      session.flash('error', error instanceof Error ? error.message : 'Could not resend the code.')
      return response.redirect().back()
    }

    session.flash('success', 'Mobile verification code resent.')
    return response.redirect().back()
  }

  async verifyEmail({ request, session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user) {
      session.flash('error', 'Session expired. Please start again.')
      return response.redirect().toPath('/forgot-password')
    }

    const { code } = await request.validateUsing(emailCodeValidator)

    try {
      await VerificationCodeService.verify(user, 'email', code)
    } catch (error) {
      throw new vineErrors.E_VALIDATION_ERROR([
        {
          field: 'code',
          message: error instanceof Error ? error.message : 'Invalid verification code.',
          rule: 'verificationCode',
        },
      ])
    }

    session.put(PASSWORD_RESET_EMAIL_VERIFIED_KEY, true)
    session.flash('success', 'Email verified.')

    if (session.get(PASSWORD_RESET_PHONE_VERIFIED_KEY) === true) {
      return response.redirect().toPath('/reset-password')
    }

    return response.redirect().toPath('/forgot-password/verify')
  }

  async verifyPhone({ request, session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user || !user.phone) {
      session.flash('error', 'Session expired. Please start again.')
      return response.redirect().toPath('/forgot-password')
    }

    const { code } = await request.validateUsing(phoneCodeValidator)

    try {
      await VerificationCodeService.verify(user, 'phone', code)
    } catch (error) {
      throw new vineErrors.E_VALIDATION_ERROR([
        {
          field: 'code',
          message: error instanceof Error ? error.message : 'Invalid verification code.',
          rule: 'verificationCode',
        },
      ])
    }

    session.put(PASSWORD_RESET_PHONE_VERIFIED_KEY, true)
    session.flash('success', 'Mobile verified.')

    if (session.get(PASSWORD_RESET_EMAIL_VERIFIED_KEY) === true) {
      return response.redirect().toPath('/reset-password')
    }

    return response.redirect().toPath('/forgot-password/verify')
  }

  async edit({ inertia, session, response }: HttpContext) {
    const user = await this.loadResetUser(session)
    if (!user) {
      return response.redirect().toPath('/forgot-password')
    }

    if (
      session.get(PASSWORD_RESET_EMAIL_VERIFIED_KEY) !== true ||
      session.get(PASSWORD_RESET_PHONE_VERIFIED_KEY) !== true
    ) {
      return response.redirect().toPath('/forgot-password/verify')
    }

    return inertia.render('auth/reset_password', {})
  }

  async update(ctx: HttpContext) {
    const { request, session, response } = ctx
    const user = await this.loadResetUser(session)

    if (!user) {
      session.flash('error', 'Session expired. Please start again.')
      return response.redirect().toPath('/forgot-password')
    }

    if (
      session.get(PASSWORD_RESET_EMAIL_VERIFIED_KEY) !== true ||
      session.get(PASSWORD_RESET_PHONE_VERIFIED_KEY) !== true
    ) {
      return response.redirect().toPath('/forgot-password/verify')
    }

    const { newPassword } = await request.validateUsing(resetPasswordValidator)

    user.password = newPassword
    user.mustChangePassword = false
    await user.save()
    await UserSessionService.revokeAllForUser(user.id)
    this.clearResetSession(session)

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.passwordChange,
      description: 'Password reset via email and mobile OTP',
      ctx,
    })

    session.flash('success', 'Password updated. Sign in with your new password.')
    return response.redirect().toPath('/login')
  }
}
