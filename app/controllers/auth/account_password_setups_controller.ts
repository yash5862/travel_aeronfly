import type { HttpContext } from '@adonisjs/core/http'
import { ActivityActions } from '#constants/activity/activity_actions'
import {
  ACCOUNT_PASSWORD_SETUP_PURPOSE_LABELS,
  type AccountPasswordSetupPurpose,
} from '#constants/auth/account_password_setup'
import { accountPasswordSetupExpiresInHours } from '#helpers/auth/account_password_setup_expiry'
import { completeAuthenticatedLogin } from '#helpers/auth/auth_login'
import ActivityLogService from '#services/activity/activity_log_service'
import AccountPasswordSetupService from '#services/auth/account_password_setup_service'
import { accountPasswordSetupValidator } from '#validators/auth/account_password_setup'

export default class AccountPasswordSetupsController {
  async edit({ inertia, params, session, response }: HttpContext) {
    const token = String(params.token ?? '')
    const record = await AccountPasswordSetupService.findValid(token)

    if (!record) {
      session.flash(
        'error',
        'This link is invalid or has expired. Request a new one from your administrator.'
      )
      return response.redirect().toPath('/login')
    }

    const purpose = record.purpose as AccountPasswordSetupPurpose

    return inertia.render('auth/account_set_password', {
      token,
      purpose,
      purposeLabel: ACCOUNT_PASSWORD_SETUP_PURPOSE_LABELS[purpose],
      expiresInHours: accountPasswordSetupExpiresInHours(),
      email: record.user.email,
    })
  }

  async update(ctx: HttpContext) {
    const { params, request, session } = ctx
    const token = String(params.token ?? '')
    const record = await AccountPasswordSetupService.findValid(token)

    if (!record) {
      session.flash('error', 'This link is invalid or has expired.')
      return ctx.response.redirect().toPath('/login')
    }

    const user = record.user
    const payload = await request.validateUsing(accountPasswordSetupValidator)

    user.password = payload.newPassword
    user.mustChangePassword = false
    await user.save()
    await AccountPasswordSetupService.consume(record)

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.passwordChange,
      description:
        record.purpose === 'activation'
          ? 'Set password via account activation link'
          : 'Set password via admin reset link',
      meta: { purpose: record.purpose },
      request,
    })

    session.flash(
      'success',
      record.purpose === 'activation'
        ? 'Password set successfully. Continue setting up your account.'
        : 'Password updated successfully.'
    )

    return completeAuthenticatedLogin(
      ctx,
      user,
      record.purpose === 'activation' ? 'Account activated' : 'Password updated'
    )
  }
}
