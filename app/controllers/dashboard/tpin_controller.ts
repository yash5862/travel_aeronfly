import type { HttpContext } from '@adonisjs/core/http'
import hash from '@adonisjs/core/services/hash'
import { DateTime } from 'luxon'
import User from '#models/user'
import { setupTpinValidator, updateTpinValidator } from '#validators/dashboard/profile'

export default class TpinController {
  async show({ inertia, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return inertia.render('dashboard/profile_tpin', {
      hasTpin: Boolean(user.tpin),
    })
  }

  async update({ request, auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()

    if (!user.tpin) {
      const { newTpin, newTpinConfirmation } = await request.validateUsing(setupTpinValidator)
      if (newTpin !== newTpinConfirmation) {
        session.flash('error', 'Transaction PIN confirmation does not match.')
        return response.redirect().back()
      }

      user.tpin = await hash.make(newTpin)
      user.tpinChangedAt = DateTime.now()
      await user.save()
      session.flash('success', 'Transaction PIN set successfully.')
      return response.redirect().back()
    }

    const { currentTpin, currentPassword, newTpin, newTpinConfirmation } =
      await request.validateUsing(updateTpinValidator)

    if (newTpin !== newTpinConfirmation) {
      session.flash('error', 'Transaction PIN confirmation does not match.')
      return response.redirect().back()
    }

    if (!(await hash.verify(user.tpin, currentTpin))) {
      session.flash('error', 'Current Transaction PIN is incorrect.')
      return response.redirect().back()
    }

    try {
      await User.verifyCredentials(user.email, currentPassword)
    } catch {
      session.flash('error', 'Incorrect password.')
      return response.redirect().back()
    }

    user.tpin = await hash.make(newTpin)
    user.tpinChangedAt = DateTime.now()
    await user.save()

    session.flash('success', 'Transaction PIN updated successfully.')
    return response.redirect().back()
  }
}
