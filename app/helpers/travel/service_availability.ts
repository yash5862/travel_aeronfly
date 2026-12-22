import {
  TRAVEL_SERVICE_ENABLED_KEYS,
  TRAVEL_SERVICE_LABELS,
  TRAVEL_SERVICE_REASON_KEYS,
  TRAVEL_SERVICES,
  type TravelService,
} from '#constants/system/system_setting_keys'
import { readSystemSetting, writeSystemSetting } from '#helpers/system/system_settings_store'
import TravelServiceUnavailableError from '#exceptions/travel_service_unavailable_error'

export type TravelServiceState = {
  key: TravelService
  label: string
  enabled: boolean
  disabledReason: string | null
}

function parseEnabled(value: string | null): boolean {
  if (value === null) {
    return true
  }
  const normalized = value.trim().toLowerCase()
  return normalized !== 'false' && normalized !== '0' && normalized !== 'off'
}

export async function getTravelServiceState(service: TravelService): Promise<TravelServiceState> {
  const enabled = parseEnabled(await readSystemSetting(TRAVEL_SERVICE_ENABLED_KEYS[service]))
  const storedReason = await readSystemSetting(TRAVEL_SERVICE_REASON_KEYS[service])
  const reason = storedReason?.trim() ?? ''
  return {
    key: service,
    label: TRAVEL_SERVICE_LABELS[service],
    enabled,
    disabledReason: enabled ? null : reason || null,
  }
}

export async function listTravelServiceStates(): Promise<TravelServiceState[]> {
  const rows: TravelServiceState[] = []
  for (const service of TRAVEL_SERVICES) {
    rows.push(await getTravelServiceState(service))
  }
  return rows
}

export async function travelServicesEnabledMap(): Promise<Record<TravelService, boolean>> {
  const map = {} as Record<TravelService, boolean>
  for (const service of TRAVEL_SERVICES) {
    const state = await getTravelServiceState(service)
    map[service] = state.enabled
  }
  return map
}

export function travelServiceUnavailableMessage(state: TravelServiceState): string {
  if (state.disabledReason) {
    return `${state.label} is unavailable. ${state.disabledReason}`
  }
  return `${state.label} is unavailable.`
}

export async function assertTravelServiceAvailable(service: TravelService): Promise<void> {
  const state = await getTravelServiceState(service)
  if (!state.enabled) {
    throw new TravelServiceUnavailableError(travelServiceUnavailableMessage(state))
  }
}

export async function setTravelServiceEnabled(
  service: TravelService,
  enabled: boolean,
  reason?: string
): Promise<TravelServiceState> {
  await writeSystemSetting(TRAVEL_SERVICE_ENABLED_KEYS[service], enabled ? 'true' : 'false')
  await writeSystemSetting(
    TRAVEL_SERVICE_REASON_KEYS[service],
    enabled ? '' : (reason?.trim() ?? '')
  )
  return getTravelServiceState(service)
}

export async function travelServiceSearchStatus(service: TravelService) {
  const state = await getTravelServiceState(service)
  return {
    serviceEnabled: state.enabled,
    serviceUnavailable: state.enabled ? null : travelServiceUnavailableMessage(state),
  }
}
