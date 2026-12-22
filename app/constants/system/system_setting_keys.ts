export const SystemSettingKeys = {
  minimumAccountBalancePaise: 'minimum_account_balance_paise',
  aeronflyActiveEnvironment: 'aeronfly_active_environment',
  aeronflyUatClientIdEncrypted: 'aeronfly_uat_client_id_encrypted',
  aeronflyUatClientSecretEncrypted: 'aeronfly_uat_client_secret_encrypted',
  aeronflyProductionClientIdEncrypted: 'aeronfly_production_client_id_encrypted',
  aeronflyProductionClientSecretEncrypted: 'aeronfly_production_client_secret_encrypted',
  aeronflyRelayEnabled: 'aeronfly_relay_enabled',
  aeronflyRelayHost: 'aeronfly_relay_host',
  aeronflyRelaySecretEncrypted: 'aeronfly_relay_secret_encrypted',
  travelFlightEnabled: 'travel_flight_enabled',
  travelHotelEnabled: 'travel_hotel_enabled',
  travelBusEnabled: 'travel_bus_enabled',
  travelTransferEnabled: 'travel_transfer_enabled',
  travelInsuranceEnabled: 'travel_insurance_enabled',
  travelFlightDisabledReason: 'travel_flight_disabled_reason',
  travelHotelDisabledReason: 'travel_hotel_disabled_reason',
  travelBusDisabledReason: 'travel_bus_disabled_reason',
  travelTransferDisabledReason: 'travel_transfer_disabled_reason',
  travelInsuranceDisabledReason: 'travel_insurance_disabled_reason',
} as const

export type SystemSettingKey = (typeof SystemSettingKeys)[keyof typeof SystemSettingKeys]

export const AERONFLY_ENVIRONMENTS = ['uat', 'production'] as const
export type AeronflyEnvironment = (typeof AERONFLY_ENVIRONMENTS)[number]

export const TRAVEL_SERVICES = ['flight', 'hotel', 'bus', 'transfer', 'insurance'] as const
export type TravelService = (typeof TRAVEL_SERVICES)[number]

export const TRAVEL_SERVICE_ENABLED_KEYS: Record<TravelService, SystemSettingKey> = {
  flight: SystemSettingKeys.travelFlightEnabled,
  hotel: SystemSettingKeys.travelHotelEnabled,
  bus: SystemSettingKeys.travelBusEnabled,
  transfer: SystemSettingKeys.travelTransferEnabled,
  insurance: SystemSettingKeys.travelInsuranceEnabled,
}

export const TRAVEL_SERVICE_REASON_KEYS: Record<TravelService, SystemSettingKey> = {
  flight: SystemSettingKeys.travelFlightDisabledReason,
  hotel: SystemSettingKeys.travelHotelDisabledReason,
  bus: SystemSettingKeys.travelBusDisabledReason,
  transfer: SystemSettingKeys.travelTransferDisabledReason,
  insurance: SystemSettingKeys.travelInsuranceDisabledReason,
}

export const TRAVEL_SERVICE_LABELS: Record<TravelService, string> = {
  flight: 'Flights',
  hotel: 'Hotels',
  bus: 'Buses',
  transfer: 'Transfers',
  insurance: 'Insurance',
}

export const TRAVEL_SERVICE_DISABLE_PRESETS = [
  'Outside business hours',
  'Scheduled maintenance',
  'Supplier downtime',
] as const

export const AERONFLY_CLIENT_ID_MASK = '••••••••••••'
