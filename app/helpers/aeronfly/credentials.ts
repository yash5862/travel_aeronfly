import encryption from '@adonisjs/core/services/encryption'
import env from '#start/env'
import {
  AERONFLY_CLIENT_ID_MASK,
  SystemSettingKeys,
  type AeronflyEnvironment,
} from '#constants/system/system_setting_keys'
import { readSystemSetting, writeSystemSetting } from '#helpers/system/system_settings_store'

export type ResolvedAeronflyCredentials = {
  environment: AeronflyEnvironment
  clientId: string
  clientSecret: string
  hasClientId: boolean
  hasClientSecret: boolean
}

export type AeronflySlotPublicStatus = {
  slot: AeronflyEnvironment
  hasClientId: boolean
  hasClientSecret: boolean
  clientIdDisplay: string
  secretPlaceholder: string | null
}

function decryptStoredValue(
  ciphertext: string | null
): { ok: true; value: string } | { ok: false } {
  if (!ciphertext) {
    return { ok: true, value: '' }
  }

  try {
    const decrypted = encryption.decrypt(ciphertext)
    if (typeof decrypted !== 'string') {
      return { ok: false }
    }
    return { ok: true, value: decrypted.trim() }
  } catch {
    return { ok: false }
  }
}

function envClientId(environment: AeronflyEnvironment): string {
  if (environment === 'production') {
    return env.get('AERONFLY_PRODUCTION_CLIENT_ID')?.trim() ?? ''
  }
  return env.get('AERONFLY_CLIENT_ID')?.trim() ?? ''
}

function envClientSecret(environment: AeronflyEnvironment): string {
  if (environment === 'production') {
    return env.get('AERONFLY_PRODUCTION_CLIENT_SECRET')?.release().trim() ?? ''
  }
  return env.get('AERONFLY_CLIENT_SECRET')?.release().trim() ?? ''
}

function slotKeys(environment: AeronflyEnvironment) {
  if (environment === 'production') {
    return {
      clientId: SystemSettingKeys.aeronflyProductionClientIdEncrypted,
      clientSecret: SystemSettingKeys.aeronflyProductionClientSecretEncrypted,
    }
  }
  return {
    clientId: SystemSettingKeys.aeronflyUatClientIdEncrypted,
    clientSecret: SystemSettingKeys.aeronflyUatClientSecretEncrypted,
  }
}

async function resolveSlotValue(
  ciphertext: string | null,
  fallback: string
): Promise<{ value: string; decryptFailed: boolean }> {
  if (!ciphertext) {
    return { value: fallback, decryptFailed: false }
  }

  const decrypted = decryptStoredValue(ciphertext)
  if (!decrypted.ok) {
    return { value: '', decryptFailed: true }
  }
  if (decrypted.value) {
    return { value: decrypted.value, decryptFailed: false }
  }
  return { value: fallback, decryptFailed: false }
}

export async function getActiveAeronflyEnvironment(): Promise<AeronflyEnvironment> {
  const storedValue = await readSystemSetting(SystemSettingKeys.aeronflyActiveEnvironment)
  const stored = storedValue?.trim()
  return stored === 'production' ? 'production' : 'uat'
}

export async function resolveAeronflyCredentials(
  environment?: AeronflyEnvironment
): Promise<ResolvedAeronflyCredentials> {
  const active = environment ?? (await getActiveAeronflyEnvironment())
  const keys = slotKeys(active)
  const storedId = await readSystemSetting(keys.clientId)
  const storedSecret = await readSystemSetting(keys.clientSecret)
  const resolvedId = await resolveSlotValue(storedId, envClientId(active))
  const resolvedSecret = await resolveSlotValue(storedSecret, envClientSecret(active))

  const clientId = resolvedId.decryptFailed ? '' : resolvedId.value
  const clientSecret = resolvedSecret.decryptFailed ? '' : resolvedSecret.value

  return {
    environment: active,
    clientId,
    clientSecret,
    hasClientId: Boolean(clientId),
    hasClientSecret: Boolean(clientSecret),
  }
}

export async function aeronflySlotPublicStatus(
  slot: AeronflyEnvironment
): Promise<AeronflySlotPublicStatus> {
  const resolved = await resolveAeronflyCredentials(slot)
  return {
    slot,
    hasClientId: resolved.hasClientId,
    hasClientSecret: resolved.hasClientSecret,
    clientIdDisplay: resolved.hasClientId ? AERONFLY_CLIENT_ID_MASK : 'Not set',
    secretPlaceholder: resolved.hasClientSecret ? 'Leave blank to keep current secret' : null,
  }
}

export async function saveAeronflySlotCredentials(input: {
  slot: AeronflyEnvironment
  clientId?: string
  clientSecret?: string
}): Promise<{ clientIdPresent: boolean; clientSecretPresent: boolean }> {
  const keys = slotKeys(input.slot)
  const nextClientId = input.clientId?.trim() ?? ''
  const nextClientSecret = input.clientSecret?.trim() ?? ''
  const current = await resolveAeronflyCredentials(input.slot)

  if (nextClientId) {
    await writeSystemSetting(keys.clientId, encryption.encrypt(nextClientId))
  } else if (!(await readSystemSetting(keys.clientId)) && current.hasClientId) {
    await writeSystemSetting(keys.clientId, encryption.encrypt(current.clientId))
  }

  if (nextClientSecret) {
    await writeSystemSetting(keys.clientSecret, encryption.encrypt(nextClientSecret))
  } else if (!(await readSystemSetting(keys.clientSecret)) && current.hasClientSecret) {
    await writeSystemSetting(keys.clientSecret, encryption.encrypt(current.clientSecret))
  }

  const saved = await resolveAeronflyCredentials(input.slot)
  return {
    clientIdPresent: saved.hasClientId,
    clientSecretPresent: saved.hasClientSecret,
  }
}

export function productionCallsAllowed(): boolean {
  return env.get('AERONFLY_ALLOW_PRODUCTION') === true
}
