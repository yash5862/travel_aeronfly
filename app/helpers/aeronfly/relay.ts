import encryption from '@adonisjs/core/services/encryption'
import { SystemSettingKeys } from '#constants/system/system_setting_keys'
import { readSystemSetting, writeSystemSetting } from '#helpers/system/system_settings_store'

export const AERONFLY_RELAY_SECRET_HEADER = 'X-Aeronfly-Relay-Secret'
export const AERONFLY_RELAY_FORWARD_PATH = '/api/dev/aeronfly-relay/forward'

export type AeronflyRelayPublicStatus = {
  enabled: boolean
  host: string | null
  secretConfigured: boolean
  clientEnabled: boolean
  serverEnabled: boolean
}

export function normalizeAeronflyRelayHost(raw: string): string {
  return raw.trim().replace(/\/+$/, '')
}

export function buildAeronflyRelayForwardUrl(host: string): string {
  return `${normalizeAeronflyRelayHost(host)}${AERONFLY_RELAY_FORWARD_PATH}`
}

export function assertAeronflyRelayHost(raw: string): string {
  const host = normalizeAeronflyRelayHost(raw)
  if (!host) {
    return ''
  }

  let url: URL
  try {
    url = new URL(host)
  } catch {
    throw new Error('Relay host must be a valid HTTPS origin.')
  }

  if (url.protocol !== 'https:') {
    throw new Error('Relay host must use HTTPS.')
  }
  if (url.username || url.password) {
    throw new Error('Relay host must not include credentials.')
  }
  if (url.pathname !== '/' && url.pathname !== '') {
    throw new Error('Relay host must be an origin without a path.')
  }
  if (url.search || url.hash) {
    throw new Error('Relay host must be an origin without a query or hash.')
  }

  return `${url.protocol}//${url.host}`
}

function decryptRelaySecret(ciphertext: string | null): string {
  if (!ciphertext) {
    return ''
  }
  try {
    const decrypted = encryption.decrypt(ciphertext)
    return typeof decrypted === 'string' ? decrypted.trim() : ''
  } catch {
    return ''
  }
}

export async function isAeronflyRelayEnabled(): Promise<boolean> {
  const stored = await readSystemSetting(SystemSettingKeys.aeronflyRelayEnabled)
  const value = stored?.trim()
  return value === 'true' || value === '1'
}

export async function aeronflyRelayHost(): Promise<string> {
  const stored = (await readSystemSetting(SystemSettingKeys.aeronflyRelayHost)) ?? ''
  return normalizeAeronflyRelayHost(stored)
}

export async function aeronflyRelaySecret(): Promise<string> {
  return decryptRelaySecret(await readSystemSetting(SystemSettingKeys.aeronflyRelaySecretEncrypted))
}

export async function isAeronflyRelayServerEnabled(): Promise<boolean> {
  if (!(await isAeronflyRelayEnabled())) {
    return false
  }
  return !(await aeronflyRelayHost())
}

export async function isAeronflyRelayClientEnabled(): Promise<boolean> {
  if (!(await isAeronflyRelayEnabled())) {
    return false
  }
  const host = await aeronflyRelayHost()
  const secret = await aeronflyRelaySecret()
  return Boolean(host && secret)
}

export async function missingAeronflyRelayClientSettings(): Promise<string[]> {
  if (!(await isAeronflyRelayEnabled())) {
    return []
  }
  if (await isAeronflyRelayServerEnabled()) {
    return []
  }

  const missing: string[] = []
  if (!(await aeronflyRelayHost())) {
    missing.push('relay host')
  }
  if (!(await aeronflyRelaySecret())) {
    missing.push('relay secret')
  }
  return missing
}

export function aeronflyRelayIncompleteMessage(missing: string[]): string {
  const labels = missing.length > 0 ? missing.join(', ') : 'relay host, relay secret'
  return `AeronFly relay client is not configured. Set: ${labels} in Admin → System settings → AeronFly.`
}

export async function aeronflyRelayPublicStatus(): Promise<AeronflyRelayPublicStatus> {
  const enabled = await isAeronflyRelayEnabled()
  const host = await aeronflyRelayHost()
  const secretConfigured = Boolean(await aeronflyRelaySecret())
  return {
    enabled,
    host: host || null,
    secretConfigured,
    clientEnabled: enabled && Boolean(host && secretConfigured),
    serverEnabled: enabled && !host,
  }
}

export async function saveAeronflyRelaySettings(input: {
  enabled: boolean
  host?: string
  secret?: string
}): Promise<AeronflyRelayPublicStatus> {
  const host = assertAeronflyRelayHost(input.host ?? '')
  await writeSystemSetting(SystemSettingKeys.aeronflyRelayEnabled, input.enabled ? 'true' : 'false')
  await writeSystemSetting(SystemSettingKeys.aeronflyRelayHost, host)

  const nextSecret = input.secret?.trim() ?? ''
  if (nextSecret) {
    await writeSystemSetting(
      SystemSettingKeys.aeronflyRelaySecretEncrypted,
      encryption.encrypt(nextSecret)
    )
  }

  return aeronflyRelayPublicStatus()
}

export async function forwardAeronflyViaRelay(input: {
  method: 'GET' | 'POST'
  url: string
  body?: Record<string, unknown>
  timeoutMs: number
}): Promise<{ status: number; body: unknown }> {
  const missing = await missingAeronflyRelayClientSettings()
  if (missing.length > 0) {
    throw new Error(aeronflyRelayIncompleteMessage(missing))
  }

  const host = await aeronflyRelayHost()
  const secret = await aeronflyRelaySecret()
  if (!host || !secret) {
    throw new Error(aeronflyRelayIncompleteMessage(['relay host', 'relay secret']))
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), input.timeoutMs)
  try {
    const response = await fetch(buildAeronflyRelayForwardUrl(host), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        [AERONFLY_RELAY_SECRET_HEADER]: secret,
      },
      body: JSON.stringify({
        method: input.method,
        url: input.url,
        body: input.body ?? {},
      }),
      signal: controller.signal,
    })
    const text = await response.text()
    let parsed: unknown = text
    try {
      parsed = text ? JSON.parse(text) : null
    } catch {
      parsed = { message: text }
    }
    return { status: response.status, body: parsed }
  } finally {
    clearTimeout(timer)
  }
}
