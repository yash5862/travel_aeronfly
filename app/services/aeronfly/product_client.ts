import AeronflyApiLog from '#models/aeronfly_api_log'
import { joinAeronflyUrl, type AeronflyProduct } from '#helpers/aeronfly/host'
import { resolveActiveAeronflyProductBase } from '#helpers/aeronfly/active_host'
import { resolveAeronflyCredentials } from '#helpers/aeronfly/credentials'
import { aeronflyPublicHost } from '#helpers/aeronfly/public_host'
import { redactAeronflyPayload } from '#helpers/aeronfly/redact'
import { getAeronflyTransport } from '#services/aeronfly/transport'
import { isAeronflyRelayClientEnabled } from '#helpers/aeronfly/relay'
import { publicVendorMessage } from '#helpers/aeronfly/public_vendor_message'
import {
  AeronflyCallError,
  AeronflyConfigError,
  type AeronflyCallResult,
  type AeronflyPublicSupplierStatus,
} from '#services/aeronfly/aeronfly_client'

async function resolveProductCallTarget(product: AeronflyProduct) {
  const credentials = await resolveAeronflyCredentials()
  let baseUrl: string | null = null
  let hostError: string | null = null
  try {
    baseUrl = await resolveActiveAeronflyProductBase(product)
  } catch (error) {
    hostError = error instanceof Error ? error.message : 'AeronFly host is not allowed.'
  }

  return { credentials, baseUrl, hostError }
}

async function productConfigured(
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

export async function aeronflyProductStatus(
  product: AeronflyProduct
): Promise<AeronflyPublicSupplierStatus> {
  const { credentials, baseUrl, hostError } = await resolveProductCallTarget(product)
  return {
    configured: await productConfigured(credentials, baseUrl),
    host: aeronflyPublicHost(baseUrl),
    hostError,
    hasClientId: credentials.hasClientId,
    hasClientSecret: credentials.hasClientSecret,
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function pickTraceId(body: unknown): string | null {
  const record = asRecord(body)
  if (!record) {
    return null
  }
  if (typeof record.trace_id === 'string') {
    return record.trace_id
  }
  const data = asRecord(record.data)
  if (typeof data?.trace_id === 'string') {
    return data.trace_id
  }
  return null
}

export default class AeronflyProductClient {
  constructor(private product: AeronflyProduct) {}

  async post(
    endpoint: string,
    body: Record<string, unknown>,
    userId: number | null
  ): Promise<AeronflyCallResult> {
    return this.call('POST', endpoint, body, userId)
  }

  async get(
    endpoint: string,
    query: Record<string, string>,
    userId: number | null
  ): Promise<AeronflyCallResult> {
    const params = new URLSearchParams(query)
    const path = params.size > 0 ? `${endpoint}?${params.toString()}` : endpoint
    return this.call('GET', path, query, userId)
  }

  private async call(
    method: 'GET' | 'POST',
    endpoint: string,
    payload: Record<string, unknown>,
    userId: number | null
  ): Promise<AeronflyCallResult> {
    const { credentials, baseUrl, hostError } = await resolveProductCallTarget(this.product)
    if (!baseUrl || !(await productConfigured(credentials, baseUrl))) {
      throw new AeronflyConfigError(hostError ?? 'AeronFly credentials are not configured.')
    }

    const url = joinAeronflyUrl(baseUrl, endpoint)
    const headers = {
      'client-Id': credentials.clientId,
      'client-secret': credentials.clientSecret,
      'Content-Type': 'application/json',
    }
    const started = Date.now()
    let httpStatus: number | null = null
    let responseBody: unknown = null
    let outcome = 'error'
    let errorMessage: string | null = null

    try {
      const transport = getAeronflyTransport()
      const response =
        method === 'GET'
          ? await (transport.get
              ? transport.get(url, headers, 45_000)
              : Promise.reject(new Error('AeronFly GET transport is not available.')))
          : await transport.post(url, headers, payload, 45_000)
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

    const log = await AeronflyApiLog.create({
      userId,
      product: this.product,
      endpoint: endpoint.split('?')[0] ?? endpoint,
      clientReferenceId:
        typeof payload.client_referenceId === 'string' ? payload.client_referenceId : null,
      traceId: pickTraceId(responseBody),
      httpStatus,
      durationMs: Date.now() - started,
      outcome,
      requestPayload: redactAeronflyPayload(payload),
      responsePayload: redactAeronflyPayload(responseBody),
      errorMessage,
    })

    if (outcome !== 'ok') {
      throw new AeronflyCallError(errorMessage ?? `AeronFly ${endpoint} failed.`, outcome)
    }

    return { httpStatus: httpStatus ?? 0, body: responseBody, logId: log.id }
  }
}

export { AeronflyCallError, AeronflyConfigError }
