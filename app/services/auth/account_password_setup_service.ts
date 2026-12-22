import { createHash, randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'
import { appUrl } from '#config/app'
import type { AccountPasswordSetupPurpose } from '#constants/auth/account_password_setup'
import { accountPasswordSetupExpiresInHours } from '#helpers/auth/account_password_setup_expiry'
import AccountPasswordSetupToken from '#models/account_password_setup_token'
import type User from '#models/user'

export type AccountPasswordSetupLink = {
  plainToken: string
  url: string
  path: string
  expiresAt: DateTime
}

function hashToken(plainToken: string) {
  return createHash('sha256').update(plainToken).digest('hex')
}

function normalizeAppUrl(base: string) {
  return base.replace(/\/+$/, '')
}

export default class AccountPasswordSetupService {
  static buildSetupPath(plainToken: string) {
    return `/account/set-password/${plainToken}`
  }

  static buildSetupUrl(plainToken: string) {
    return `${normalizeAppUrl(appUrl)}${this.buildSetupPath(plainToken)}`
  }

  static async issue(
    user: User,
    purpose: AccountPasswordSetupPurpose
  ): Promise<AccountPasswordSetupLink> {
    const plainToken = randomBytes(32).toString('hex')
    const expiresAt = DateTime.now().plus({ hours: accountPasswordSetupExpiresInHours() })

    await AccountPasswordSetupToken.query()
      .where('user_id', user.id)
      .where('purpose', purpose)
      .whereNull('consumed_at')
      .delete()

    await AccountPasswordSetupToken.create({
      userId: user.id,
      purpose,
      hash: hashToken(plainToken),
      expiresAt,
    })

    return {
      plainToken,
      url: this.buildSetupUrl(plainToken),
      path: this.buildSetupPath(plainToken),
      expiresAt,
    }
  }

  static async findValid(plainToken: string) {
    return AccountPasswordSetupToken.query()
      .where('hash', hashToken(plainToken))
      .whereNull('consumed_at')
      .where('expires_at', '>', DateTime.now().toSQL()!)
      .preload('user')
      .first()
  }

  static async consume(record: AccountPasswordSetupToken) {
    record.consumedAt = DateTime.now()
    await record.save()
  }
}
