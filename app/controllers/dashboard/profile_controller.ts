import type { HttpContext } from '@adonisjs/core/http'
import { errors as vineErrors } from '@vinejs/vine'
import { ActivityActions } from '#constants/activity/activity_actions'
import ActivityLogService from '#services/activity/activity_log_service'
import User from '#models/user'
import UserSessionService from '#services/auth/user_session_service'
import {
  updateProfileValidator,
  changePasswordValidator,
  profilePictureValidator,
  profileValidateValidator,
} from '#validators/dashboard/profile'
import { updateUserProfilePicture } from '#helpers/members/update_user_profile_picture'

function vineFieldErrors(
  error: InstanceType<typeof vineErrors.E_VALIDATION_ERROR>
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const message of error.messages) {
    out[message.field] = message.message
  }
  return out
}

export default class ProfileController {
  async show({ inertia, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return inertia.render('dashboard/profile', {
      profilePicture: user.profilePicture,
      hasTpin: Boolean(user.tpin),
    })
  }

  async update({ request, auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(updateProfileValidator)
    user.fullName = payload.fullName ?? null
    user.state = payload.state ?? null
    user.city = payload.city ?? null
    user.pincode = payload.pincode ?? null
    user.address = payload.address ?? null
    await user.save()
    session.flash('success', 'Profile updated successfully.')
    return response.redirect().back()
  }

  async validateProfile({ request, response }: HttpContext) {
    try {
      await request.validateUsing(profileValidateValidator)
      return response.json({ valid: true })
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return response.status(422).json({ errors: vineFieldErrors(error) })
      }

      throw error
    }
  }

  async updatePicture({ request, auth, response, session }: HttpContext) {
    const { profilePicture } = await request.validateUsing(profilePictureValidator)
    const user = auth.getUserOrFail()
    await updateUserProfilePicture(user, profilePicture)
    session.flash('success', 'Profile picture updated.')
    return response.redirect().back()
  }

  async showPassword({ inertia }: HttpContext) {
    return inertia.render('dashboard/profile_password', {})
  }

  async updatePassword(ctx: HttpContext) {
    const { request, auth, response, session } = ctx
    const payload = await request.validateUsing(changePasswordValidator)
    const user = auth.getUserOrFail()

    try {
      await User.verifyCredentials(user.email, payload.currentPassword)
    } catch {
      session.flash('error', 'Current password is incorrect.')
      return response.redirect().back()
    }

    user.password = payload.newPassword
    user.mustChangePassword = false
    await user.save()

    let revokedSessionCount = 0
    if (payload.revokeOtherSessions) {
      revokedSessionCount = await UserSessionService.revokeAllExceptCurrent(ctx, user.id)
    }

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.passwordChange,
      description: 'Changed password',
      meta: {
        revokedOtherSessions: payload.revokeOtherSessions,
        revokedSessionCount,
      },
      request,
    })

    session.flash(
      'success',
      payload.revokeOtherSessions && revokedSessionCount > 0
        ? `Password changed successfully. ${revokedSessionCount} other active session${revokedSessionCount === 1 ? '' : 's'} signed out.`
        : 'Password changed successfully.'
    )
    return response.redirect().back()
  }
}
