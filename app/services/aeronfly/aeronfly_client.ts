import AeronflyApiLog from '#models/aeronfly_api_log'
import { AERONFLY_FLIGHT_PATHS, type AeronflyFlightPath } from '#constants/aeronfly/endpoints'
import { joinAeronflyUrl } from '#helpers/aeronfly/host'
import { resolveActiveAeronflyFlightBase } from '#helpers/aeronfly/active_host'
import { resolveAeronflyCredentials } from '#helpers/aeronfly/credentials'
import { aeronflyPublicHost } from '#helpers/aeronfly/public_host'
import { redactAeronflyPayload } from '#helpers/aeronfly/redact'
import { getAeronflyTransport } from '#services/aeronfly/transport'
import { isAeronflyRelayClientEnabled } from '#helpers/aeronfly/relay'
import { publicVendorMessage } from '#helpers/aeronfly/public_vendor_message'

export class AeronflyConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AeronflyConfigError'
  }
}

export class AeronflyCallError extends Error {
  constructor(
    message: string,
    public outcome: string
  ) {
    super(message)
    this.name = 'AeronflyCallError'
  }
}

export type AeronflyCallResult = {
  httpStatus: number
  body: unknown
  logId: number
}

export type AeronflyPublicSupplierStatus = {
  configured: boolean
  host: string | null
  hostError: string | null
  hasClientId: boolean
  hasClientSecret: boolean
}

async function resolveFlightCallTarget() {
  const credentials = await resolveAeronflyCredentials()
  let baseUrl: string | null = null
  let hostError: string | null = null
  try {
    baseUrl = await resolveActiveAeronflyFlightBase()
  } catch (error) {
    hostError = error instanceof Error ? error.message : 'AeronFly host is not allowed.'
  }

  return { credentials, baseUrl, hostError }
}

async function supplierConfigured(
  credentials: { hasClientId: boolean; hasClientSecret: boolean },
  baseUrl: string | null
) {
  if (!baseUrl) {
    return false
  }
  if (await isAeronflyRelayClientEnabled()) {
    return true
  }
  return Boolean(credentials.hasClientId && credentials.hasClientSecret)
}

export async function aeronflySupplierStatus(): Promise<AeronflyPublicSupplierStatus> {
  const { credentials, baseUrl, hostError } = await resolveFlightCallTarget()
  return {
    configured: await supplierConfigured(credentials, baseUrl),
    host: aeronflyPublicHost(baseUrl),
    hostError,
    hasClientId: credentials.hasClientId,
    hasClientSecret: credentials.hasClientSecret,
  }
}

export default class AeronflyClient {
  async search(body: Record<string, unknown>, userId: number | null) {
    return this.post(AERONFLY_FLIGHT_PATHS.search, body, userId)
  }

  async fareRule(body: Record<string, unknown>, userId: number | null) {
    return this.post(AERONFLY_FLIGHT_PATHS.fareRule, body, userId)
  }

  async fareQuote(body: Record<string, unknown>, userId: number | null) {
    return this.post(AERONFLY_FLIGHT_PATHS.fareQuote, body, userId)
  }

  async book(body: Record<string, unknown>, userId: number | null) {
    return this.post(AERONFLY_FLIGHT_PATHS.book, body, userId)
  }

  async ticket(body: Record<string, unknown>, userId: number | null) {
    return this.post(AERONFLY_FLIGHT_PATHS.ticket, body, userId)
  }

  async fetchBookings(
    body: { booking_id: number; client_referenceId: string },
    userId: number | null
  ) {
    return this.post(AERONFLY_FLIGHT_PATHS.fetchBookings, body, userId)
  }

  async cancellationCharges(
    body: {
      client_referenceId: string
      booking_id: number
      request_type: 'full_cancellation'
    },
    userId: number | null
  ) {
    return this.post(AERONFLY_FLIGHT_PATHS.cancellationCharges, body, userId)
  }

  async cancel(
    body: {
      client_referenceId: string
      booking_id: number
      request_type: 'full_cancellation'
      reason: string
      remarks: string
    },
    userId: number | null
  ) {
    return this.post(AERONFLY_FLIGHT_PATHS.cancel, body, userId)
  }

  async cancellationStatus(
    body: { request_id: string; client_referenceId: string },
    userId: number | null
  ) {
    return this.post(AERONFLY_FLIGHT_PATHS.cancellationStatus, body, userId)
  }

  private async post(
    endpoint: AeronflyFlightPath,
    body: Record<string, unknown>,
    userId: number | null
  ): Promise<AeronflyCallResult> {
    const { credentials, baseUrl, hostError } = await resolveFlightCallTarget()
    if (!baseUrl || !(await supplierConfigured(credentials, baseUrl))) {
      throw new AeronflyConfigError(hostError ?? 'AeronFly credentials are not configured.')
    }

    const url = joinAeronflyUrl(baseUrl, endpoint)
    const started = Date.now()
    let httpStatus: number | null = null
    let responseBody: unknown = null
    let outcome = 'error'
    let errorMessage: string | null = null

    try {
      const response = await getAeronflyTransport().post(
        url,
        {
          'client-Id': credentials.clientId,
          'client-secret': credentials.clientSecret,
          'Content-Type': 'application/json',
        },
        body,
        45_000
      )
      httpStatus = response.status
      responseBody = response.body
      outcome = response.status >= 200 && response.status < 300 ? 'ok' : 'http_error'
      if (outcome !== 'ok') {
        errorMessage = publicVendorMessage(response.body)
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'AeronFly request failed.'
      outcome = error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'error'
    }

    const responseRecord =
      responseBody && typeof responseBody === 'object'
        ? (responseBody as Record<string, unknown>)
        : null

    const log = await AeronflyApiLog.create({
      userId,
      endpoint,
      clientReferenceId:
        typeof body.client_referenceId === 'string' ? body.client_referenceId : null,
      traceId: typeof responseRecord?.trace_id === 'string' ? responseRecord.trace_id : null,
      httpStatus,
      durationMs: Date.now() - started,
      outcome,
      requestPayload: redactAeronflyPayload(body),
      responsePayload: redactAeronflyPayload(responseBody),
      errorMessage,
    })

    if (outcome !== 'ok') {
      throw new AeronflyCallError(errorMessage ?? `AeronFly ${endpoint} failed.`, outcome)
    }

    return { httpStatus: httpStatus ?? 0, body: responseBody, logId: log.id }
  }
}
