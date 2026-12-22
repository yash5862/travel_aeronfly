import User from '#models/user'
import { normalizeLoginIdentifier } from '#helpers/auth/login_identifier'

const MOBILE_REGEX = /^[6-9]\d{9}$/

export async function findUserByLogin(login: string): Promise<User | null> {
  const normalized = normalizeLoginIdentifier(login)

  if (MOBILE_REGEX.test(normalized)) {
    return User.query().where('phone', normalized).first()
  }

  return User.query().where('email', normalized).first()
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain || !local) {
    return email
  }

  const visible = local.slice(0, Math.min(2, local.length))
  return `${visible}${'*'.repeat(Math.max(1, local.length - visible.length))}@${domain}`
}

export function maskPhone(phone: string): string {
  if (phone.length <= 4) {
    return phone
  }

  return `${'*'.repeat(phone.length - 4)}${phone.slice(-4)}`
}
