import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { StatusPageRange, StatusPageRenderer } from '@adonisjs/core/types/http'
import { errors as bouncerErrors } from '@adonisjs/bouncer'

const ACCESS_DENIED_MESSAGE = 'You do not have access to this page.'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction
  protected renderStatusPages = true

  protected statusPages: Record<StatusPageRange, StatusPageRenderer> = {
    '403': (_, { inertia }) =>
      inertia.render('errors/forbidden', { message: ACCESS_DENIED_MESSAGE }),
    '404': (_, { inertia }) => inertia.render('errors/not_found', {}),
    '500..599': (_, { inertia }) => inertia.render('errors/server_error', {}),
  }

  protected isJsonApiRequest(ctx: HttpContext) {
    if (ctx.request.header('X-Inertia')) {
      return false
    }
    if (ctx.request.ajax()) {
      return true
    }
    return ctx.request.accepts(['json', 'html']) === 'json'
  }

  protected async handleAuthorizationFailure(ctx: HttpContext) {
    if (this.isJsonApiRequest(ctx)) {
      return ctx.response.status(403).json({
        message: ACCESS_DENIED_MESSAGE,
        error: ACCESS_DENIED_MESSAGE,
      })
    }

    if (ctx.request.header('X-Inertia')) {
      ctx.session.flash('error', ACCESS_DENIED_MESSAGE)
      return ctx.response.redirect().back()
    }

    return ctx.response.redirect().toPath('/forbidden')
  }

  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof bouncerErrors.E_AUTHORIZATION_FAILURE) {
      return this.handleAuthorizationFailure(ctx)
    }

    return super.handle(error, ctx)
  }
}
