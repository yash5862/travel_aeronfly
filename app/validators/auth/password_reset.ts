import vine from '@vinejs/vine'
import { isValidLoginIdentifier, normalizeLoginIdentifier } from '#helpers/auth/login_identifier'

const loginIdentifierRule = vine.createRule(
  async (value, _options, field) => {
    if (typeof value !== 'string' || !value) {
      return
    }

    const normalized = normalizeLoginIdentifier(value)
    if (!(await isValidLoginIdentifier(normalized))) {
      field.report(
        'The {{ field }} field must be a valid email or 10-digit mobile number',
        'loginIdentifier',
        field
      )
      return
    }

    field.mutate(normalized, field)
  },
  { name: 'loginIdentifier', isAsync: true }
)

export const loginIdentifierValidator = vine.create({
  login: vine.string().trim().use(loginIdentifierRule()),
})

export const emailCodeValidator = vine.create({
  code: vine
    .string()
    .trim()
    .fixedLength(6)
    .regex(/^\d{6}$/),
})

export const phoneCodeValidator = vine.create({
  code: vine
    .string()
    .trim()
    .fixedLength(6)
    .regex(/^\d{6}$/),
})

export const resetPasswordValidator = vine.create({
  newPassword: vine.string().minLength(8).maxLength(32).confirmed({
    as: 'newPasswordConfirmation',
  }),
})

export const totpChallengeValidator = vine.create({
  code: vine.string().trim().minLength(5).maxLength(20),
})
