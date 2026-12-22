import { randomInt } from 'node:crypto'
import hash from '@adonisjs/core/services/hash'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import VerificationCode from '#models/verification_code'
import type User from '#models/user'
import {
  VERIFICATION_CODE_RESEND_COOLDOWN_SECONDS,
  VERIFICATION_CODE_TTL_MINUTES,
} from '#constants/auth/verification_code'

const testIssuedCodes = new Map<string, string>()

function testKey(userId: number, channel: 'email' | 'phone') {
  return `${userId}:${channel}`
}

function generateNumericCode(length = 6) {
  const max = 10 ** length
  return String(randomInt(0, max)).padStart(length, '0')
}

export default class VerificationCodeService {
  /** Test-only peek. Never log or render this value. */
  static lastIssuedCodeForTests(userId: number, channel: 'email' | 'phone') {
    if (!app.inTest) {
      return null
    }
    return testIssuedCodes.get(testKey(userId, channel)) ?? null
  }

  static async lastIssuedAt(user: User, channel: 'email' | 'phone') {
    const record = await VerificationCode.query()
      .where('user_id', user.id)
      .where('channel', channel)
      .orderBy('created_at', 'desc')
      .first()

    return record?.createdAt ?? null
  }

  static resendCooldownRemaining(sentAt: DateTime | null): number {
    if (!sentAt) {
      return 0
    }

    const elapsed = DateTime.now().diff(sentAt, 'seconds').seconds ?? 0
    const remaining = Math.ceil(VERIFICATION_CODE_RESEND_COOLDOWN_SECONDS - elapsed)
    return Math.max(0, remaining)
  }

  static async issue(user: User, channel: 'email' | 'phone') {
    const sentAt = await this.lastIssuedAt(user, channel)
    const remaining = this.resendCooldownRemaining(sentAt)
    if (remaining > 0) {
      throw new Error(`Please wait ${remaining} seconds before requesting a new code.`)
    }

    await VerificationCode.query().where('user_id', user.id).where('channel', channel).delete()

    const code = generateNumericCode()
    const record = await VerificationCode.create({
      userId: user.id,
      channel,
      codeHash: await hash.make(code),
      expiresAt: DateTime.now().plus({ minutes: VERIFICATION_CODE_TTL_MINUTES }),
    })

    if (app.inTest) {
      testIssuedCodes.set(testKey(user.id, channel), code)
    }

    return { code, record }
  }

  static async verify(user: User, channel: 'email' | 'phone', code: string) {
    const record = await VerificationCode.query()
      .where('user_id', user.id)
      .where('channel', channel)
      .orderBy('created_at', 'desc')
      .first()

    if (!record) {
      throw new Error('No verification code found. Please request a new one.')
    }

    if (record.expiresAt < DateTime.now()) {
      await record.delete()
      throw new Error('Verification code has expired. Please request a new one.')
    }

    const valid = await hash.verify(record.codeHash, code)
    if (!valid) {
      throw new Error('Invalid verification code.')
    }

    await VerificationCode.query().where('user_id', user.id).where('channel', channel).delete()
    if (app.inTest) {
      testIssuedCodes.delete(testKey(user.id, channel))
    }
    return true
  }
}
