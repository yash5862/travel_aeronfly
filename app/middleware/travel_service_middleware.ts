import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { TravelService } from '#constants/system/system_setting_keys'
import { assertTravelServiceAvailable } from '#helpers/travel/service_availability'
import TravelServiceUnavailableError from '#exceptions/travel_service_unavailable_error'

export default class TravelServiceMiddleware {
  async handle(ctx: HttpContext, next: NextFn, service: TravelService) {
    try {
      await assertTravelServiceAvailable(service)
    } catch (error) {
      const message =
        error instanceof TravelServiceUnavailableError
          ? error.message
          : 'This travel service is unavailable.'
      ctx.session.flash('error', message)
      return ctx.response.redirect().back()
    }

    return next()
  }
}
