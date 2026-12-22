import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

export default class HealthController {
  async show({ response }: HttpContext) {
    await db.rawQuery('select 1 as ok')
    return response.ok({
      status: 'ok',
      service: 'latrix-travel',
    })
  }
}
