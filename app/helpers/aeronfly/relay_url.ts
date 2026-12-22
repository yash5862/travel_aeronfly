import {
  AERONFLY_UAT_BUS_BASE,
  AERONFLY_UAT_FLIGHT_BASE,
  AERONFLY_UAT_HOTEL_BASE,
  AERONFLY_UAT_INSURANCE_BASE,
  AERONFLY_UAT_TRANSFER_BASE,
  AERONFLY_PRODUCTION_FLIGHT_BASE,
} from '#helpers/aeronfly/host'
import { productionCallsAllowed } from '#helpers/aeronfly/credentials'

const UAT_BASES = [
  AERONFLY_UAT_FLIGHT_BASE,
  AERONFLY_UAT_HOTEL_BASE,
  AERONFLY_UAT_BUS_BASE,
  AERONFLY_UAT_TRANSFER_BASE,
  AERONFLY_UAT_INSURANCE_BASE,
]

function matchesDocumentedBase(url: URL, base: string): boolean {
  const documented = new URL(base)
  if (url.protocol !== 'https:' || url.hostname !== documented.hostname) {
    return false
  }
  const path = url.pathname.replace(/\/+$/, '')
  const basePath = documented.pathname.replace(/\/+$/, '')
  return path === basePath || path.startsWith(`${basePath}/`)
}

export function assertAeronflyRelayTargetUrl(raw: string): string {
  const value = raw.trim()
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('A valid AeronFly https url is required.')
  }

  if (url.protocol !== 'https:') {
    throw new Error('A valid AeronFly https url is required.')
  }
  if (url.username || url.password) {
    throw new Error('AeronFly relay url must not include credentials.')
  }

  if (UAT_BASES.some((base) => matchesDocumentedBase(url, base))) {
    return value
  }

  if (productionCallsAllowed() && matchesDocumentedBase(url, AERONFLY_PRODUCTION_FLIGHT_BASE)) {
    return value
  }

  throw new Error('AeronFly relay url is not an allowed supplier URL.')
}
