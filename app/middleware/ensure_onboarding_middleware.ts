import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

const ALLOWED_PREFIXES = ['/dashboard/profile', '/logout']

/**
 * Travel onboarding gate: require a chosen password. KYC is not used.
 */
export default class EnsureOnboardingMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const user = ctx.auth.user
    if (!user?.mustChangePassword) {
      return next()
    }

    const path = ctx.request.url().split('?')[0] ?? ''
    if (ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
      return next()
    }

    ctx.session.flash('error', 'Set a new password before continuing.')
    return ctx.response.redirect().toPath('/dashboard/profile/password')
  }
}
