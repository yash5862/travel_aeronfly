import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { Authenticators } from '@adonisjs/auth/types'
import UserSessionService from '#services/auth/user_session_service'

export default class AuthMiddleware {
  redirectTo = '/login'

  private redirectToLogin(ctx: HttpContext) {
    const intended = ctx.request.url(true)
    if (intended && !intended.startsWith('/login')) {
      ctx.session.setIntendedUrl(intended)
    }
    return ctx.response.redirect().withQs(false).toPath(this.redirectTo)
  }

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {}
  ) {
    for (const guard of options.guards || [ctx.auth.defaultGuard]) {
      if (await ctx.auth.use(guard).check()) {
        const user = ctx.auth.user
        if (user?.isLoginBlocked) {
          await ctx.auth.use('web').logout()
          ctx.session.flash(
            'error',
            user.isLocked
              ? 'This account has been locked. Contact your administrator.'
              : 'This account has been deactivated. Contact your administrator.'
          )
          return this.redirectToLogin(ctx)
        }

        if (user) {
          const active = await UserSessionService.assertCurrentActive(ctx, user.id)
          if (!active) {
            await ctx.auth.use('web').logout()
            ctx.session.flash('error', 'This session was signed out. Please sign in again.')
            return this.redirectToLogin(ctx)
          }
          await UserSessionService.touchCurrent(ctx, user.id)
        }

        return next()
      }
    }

    return this.redirectToLogin(ctx)
  }
}
