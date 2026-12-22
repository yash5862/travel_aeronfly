import vine from '@vinejs/vine'
import { AERONFLY_ENVIRONMENTS } from '#constants/system/system_setting_keys'

export const updateSystemSettingsValidator = vine.create({
  minimumAccountBalanceRupees: vine.number().nonNegative().optional(),
})

export const updateAeronflySettingsValidator = vine.create({
  slot: vine.enum(AERONFLY_ENVIRONMENTS).optional(),
  clientId: vine.string().trim().maxLength(240).optional(),
  clientSecret: vine.string().trim().maxLength(240).optional(),
  activeEnvironment: vine.enum(AERONFLY_ENVIRONMENTS).optional(),
})

export const updateAeronflyRelayValidator = vine.create({
  relayEnabled: vine.boolean().optional(),
  relayHost: vine.string().trim().maxLength(240).optional(),
  relaySecret: vine.string().trim().maxLength(240).optional(),
})

export const updateTravelServiceValidator = vine.create({
  enabled: vine.boolean(),
  disabledReason: vine.string().trim().maxLength(240).optional(),
})
