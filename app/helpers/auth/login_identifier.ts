import vine from '@vinejs/vine'

const MOBILE_REGEX = /^[6-9]\d{9}$/

const emailValidator = vine.create({
  address: vine.string().email().maxLength(254),
})

export function normalizeLoginIdentifier(raw: string): string {
  const trimmed = raw.trim()
  if (MOBILE_REGEX.test(trimmed)) {
    return trimmed
  }
  return trimmed.toLowerCase()
}

export async function isValidLoginIdentifier(value: string): Promise<boolean> {
  if (MOBILE_REGEX.test(value)) {
    return true
  }

  try {
    await emailValidator.validate({ address: value })
    return true
  } catch {
    return false
  }
}
