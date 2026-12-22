import env from '#start/env'
import {
  AERONFLY_PRODUCTION_FLIGHT_BASE,
  AERONFLY_UAT_FLIGHT_BASE,
  AeronflyHostError,
  resolveAeronflyFlightBase,
  resolveAeronflyProductBase,
  type AeronflyProduct,
} from '#helpers/aeronfly/host'
import { getActiveAeronflyEnvironment, productionCallsAllowed } from '#helpers/aeronfly/credentials'

const PRODUCT_ENV: Record<
  AeronflyProduct,
  | 'AERONFLY_HOTEL_BASE_URL'
  | 'AERONFLY_BUS_BASE_URL'
  | 'AERONFLY_TRANSFER_BASE_URL'
  | 'AERONFLY_INSURANCE_BASE_URL'
> = {
  hotel: 'AERONFLY_HOTEL_BASE_URL',
  bus: 'AERONFLY_BUS_BASE_URL',
  transfer: 'AERONFLY_TRANSFER_BASE_URL',
  insurance: 'AERONFLY_INSURANCE_BASE_URL',
}

export async function resolveActiveAeronflyFlightBase(): Promise<string> {
  const environment = await getActiveAeronflyEnvironment()
  const allowProduction = productionCallsAllowed()

  if (environment === 'production') {
    return resolveAeronflyFlightBase({
      baseUrl: AERONFLY_PRODUCTION_FLIGHT_BASE,
      allowProduction,
    })
  }

  const envBase = env.get('AERONFLY_BASE_URL')?.trim() ?? ''
  const uatBase =
    envBase && envBase.includes('uat.aeronfly.com') ? envBase : AERONFLY_UAT_FLIGHT_BASE

  return resolveAeronflyFlightBase({
    baseUrl: uatBase,
    allowProduction: false,
  })
}

export async function resolveActiveAeronflyProductBase(product: AeronflyProduct): Promise<string> {
  const environment = await getActiveAeronflyEnvironment()
  const allowProduction = productionCallsAllowed()

  if (environment === 'production' && !allowProduction) {
    throw new AeronflyHostError(
      'AeronFly production host is blocked until production settings are confirmed in writing.'
    )
  }

  return resolveAeronflyProductBase({
    product,
    baseUrl: env.get(PRODUCT_ENV[product]),
    allowProduction: false,
  })
}

export async function activeLaunchFlightBaseUrl(): Promise<string | null> {
  const environment = await getActiveAeronflyEnvironment()
  if (environment === 'production') {
    return AERONFLY_PRODUCTION_FLIGHT_BASE
  }
  return env.get('AERONFLY_BASE_URL') ?? AERONFLY_UAT_FLIGHT_BASE
}
