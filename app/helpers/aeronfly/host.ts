export const AERONFLY_UAT_FLIGHT_BASE = 'https://uat.aeronfly.com/api/serviceapi-uat/api/flight'

/** Production API origin listed on the public AeronFly introduction page. Host stays blocked until production is allowed. */
export const AERONFLY_PRODUCTION_API_ORIGIN = 'https://api.aeronfly.travel'

/** Flight production base derived from the public introduction page. Other product production paths are unconfirmed. */
export const AERONFLY_PRODUCTION_FLIGHT_BASE =
  'https://api.aeronfly.travel/api/serviceapi-prod/api/flight'

export const AERONFLY_UAT_HOTEL_BASE = 'https://uat.aeronfly.com/api/serviceapi-uat/api/hotel'
export const AERONFLY_UAT_BUS_BASE = 'https://uat.aeronfly.com/api/serviceapi-uat/api/bus'
export const AERONFLY_UAT_TRANSFER_BASE = 'https://uat.aeronfly.com/api/serviceapi-uat/api/transfer'
export const AERONFLY_UAT_INSURANCE_BASE =
  'https://uat.aeronfly.com/api/serviceapi-uat/api/insurance'

export const AERONFLY_PRODUCTS = ['hotel', 'bus', 'transfer', 'insurance'] as const
export type AeronflyProduct = (typeof AERONFLY_PRODUCTS)[number]

const PRODUCT_UAT_BASE: Record<AeronflyProduct, string> = {
  hotel: AERONFLY_UAT_HOTEL_BASE,
  bus: AERONFLY_UAT_BUS_BASE,
  transfer: AERONFLY_UAT_TRANSFER_BASE,
  insurance: AERONFLY_UAT_INSURANCE_BASE,
}

const BLOCKED_PRODUCTION_HOSTS = new Set(['api.aeronfly.travel', 'api.aeronfly.com'])

export class AeronflyHostError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AeronflyHostError'
  }
}

function parseHttpsUrl(raw: string): URL {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new AeronflyHostError('AeronFly base URL is not a valid URL.')
  }

  if (url.protocol !== 'https:') {
    throw new AeronflyHostError('AeronFly base URL must use HTTPS.')
  }

  return url
}

function normalizeBase(raw: string): string {
  return raw.trim().replace(/\/+$/, '')
}

export function resolveAeronflyFlightBase(input: {
  baseUrl?: string | null
  allowProduction: boolean
}): string {
  const raw = normalizeBase(input.baseUrl ?? AERONFLY_UAT_FLIGHT_BASE)
  const url = parseHttpsUrl(raw)

  if (url.hostname === 'uat.aeronfly.com') {
    return raw
  }

  if (BLOCKED_PRODUCTION_HOSTS.has(url.hostname) && !input.allowProduction) {
    throw new AeronflyHostError(
      'AeronFly production host is blocked until production settings are confirmed in writing.'
    )
  }

  if (!input.allowProduction) {
    throw new AeronflyHostError('Only the AeronFly UAT flight host is allowed.')
  }

  return raw
}

export function documentedProductUatBase(product: AeronflyProduct): string {
  return PRODUCT_UAT_BASE[product]
}

export function resolveAeronflyProductBase(input: {
  product: AeronflyProduct
  baseUrl?: string | null
  allowProduction: boolean
}): string {
  const documented = PRODUCT_UAT_BASE[input.product]
  const explicit = Boolean(input.baseUrl && input.baseUrl.trim())
  const raw = normalizeBase(input.baseUrl ?? documented)
  const url = parseHttpsUrl(raw)
  const documentedUrl = new URL(documented)

  if (
    url.hostname === documentedUrl.hostname &&
    url.pathname.replace(/\/+$/, '') === documentedUrl.pathname
  ) {
    return documented
  }

  if (!input.allowProduction || !explicit) {
    throw new AeronflyHostError(
      `Only the documented AeronFly UAT ${input.product} host and path are allowed.`
    )
  }

  return raw
}

export function joinAeronflyUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}
