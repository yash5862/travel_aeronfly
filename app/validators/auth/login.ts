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

export const loginValidator = vine.create({
  login: vine.string().trim().use(loginIdentifierRule()),
  password: vine.string().minLength(8).maxLength(32),
})
