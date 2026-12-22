import type { HttpContext } from '@adonisjs/core/http'
import { handleAeronflyRelayForwardRequest } from '#helpers/aeronfly/handle_relay_forward_request'
import { aeronflyRelayForwardValidator } from '#validators/aeronfly/relay'

export default class AeronflyRelayForwardsController {
  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(aeronflyRelayForwardValidator)
    const result = await handleAeronflyRelayForwardRequest({
      headers: request.headers(),
      payload: {
        method: payload.method,
        url: payload.url,
        body: payload.body,
      },
    })
    return response.status(result.status).send(result.body)
  }
}
