import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { ActivityActions } from '#constants/activity/activity_actions'
import { PROFILE_RECOVERY_CODES_SESSION_KEY } from '#constants/auth/auth_flow'
import ActivityLogService from '#services/activity/activity_log_service'
import { passwordConfirmValidator, totpCodeValidator } from '#validators/dashboard/profile'

export default class TotpController {
  async show({ inertia, auth, session }: HttpContext) {
    const user = auth.getUserOrFail()

    const recoveryCodes =
      (session.flashMessages.get('recoveryCodes') as string[] | undefined) ??
      (session.get(PROFILE_RECOVERY_CODES_SESSION_KEY) as string[] | undefined) ??
      []

    return inertia.render('dashboard/profile_2fa', {
      isTotpEnabled: user.isTwoFactorEnabled,
      hasPendingEnrollment: user.hasPendingTwoFactor,
      qrCodeDataUrl: user.hasPendingTwoFactor ? await user.generateQRCode() : undefined,
      manualSecret: user.hasPendingTwoFactor ? user.getEnrollmentSecret().release() : undefined,
      recoveryCodes,
    })
  }

  async enroll({ auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()

    if (user.isTwoFactorEnabled) {
      session.flash('error', '2FA is already enabled.')
      return response.redirect().back()
    }

    await user.generateSecret()

    session.flash('success', 'Scan the QR code with your authenticator app.')
    return response.redirect().back()
  }

  async verify(ctx: HttpContext) {
    const { request, auth, response, session } = ctx
    const user = auth.getUserOrFail()
    const { code } = await request.validateUsing(totpCodeValidator)

    try {
      await user.enableTwoFactor(code)
    } catch {
      session.flash('error', 'Invalid code. Please try again.')
      return response.redirect().back()
    }

    const recoveryCodes = await user.generateRecoveryCodes()

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.twoFactorEnable,
      description: 'Enabled 2FA',
      ctx,
    })
    session.flash('recoveryCodes', recoveryCodes)
    session.put(PROFILE_RECOVERY_CODES_SESSION_KEY, recoveryCodes)
    session.flash('success', '2FA enabled successfully. Save your recovery codes.')
    return response.redirect().back()
  }

  async acknowledgeRecoveryCodes({ response, session }: HttpContext) {
    session.forget(PROFILE_RECOVERY_CODES_SESSION_KEY)
    return response.redirect().toPath('/dashboard/profile/2fa')
  }

  async disable(ctx: HttpContext) {
    const { request, auth, response, session } = ctx
    const user = auth.getUserOrFail()

    if (!user.isTwoFactorEnabled) {
      session.flash('error', '2FA is not enabled.')
      return response.redirect().back()
    }

    const { currentPassword } = await request.validateUsing(passwordConfirmValidator)

    try {
      await User.verifyCredentials(user.email, currentPassword)
    } catch {
      session.flash('error', 'Incorrect password.')
      return response.redirect().back()
    }

    await user.disableTwoFactor()
    session.forget(PROFILE_RECOVERY_CODES_SESSION_KEY)

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.twoFactorDisable,
      description: 'Disabled 2FA',
      ctx,
    })
    session.flash('success', '2FA has been disabled.')
    return response.redirect().back()
  }
}
