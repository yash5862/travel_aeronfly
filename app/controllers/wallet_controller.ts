import type { HttpContext } from '@adonisjs/core/http'

/** Legacy wallet URLs redirect to the account ledger. Old pages are no longer served. */
export default class WalletController {
  async show({ response }: HttpContext) {
    return response.redirect().toPath('/account')
  }

  async loadForm({ response }: HttpContext) {
    return response.redirect().toPath('/account')
  }

  async load({ response }: HttpContext) {
    return response.redirect().toPath('/account')
  }
}
