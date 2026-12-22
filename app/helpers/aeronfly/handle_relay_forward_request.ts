import logger from '@adonisjs/core/services/logger'
import AeronflyApiLog from '#models/aeronfly_api_log'
import { resolveAeronflyCredentials } from '#helpers/aeronfly/credentials'
import { redactAeronflyPayload } from '#helpers/aeronfly/redact'
import { publicVendorMessage } from '#helpers/aeronfly/public_vendor_message'
import { assertAeronflyRelayTargetUrl } from '#helpers/aeronfly/relay_url'
import {
  AERONFLY_RELAY_SECRET_HEADER,
  aeronflyRelayHost,
  aeronflyRelaySecret,
  isAeronflyRelayEnabled,
  isAeronflyRelayServerEnabled,
} from '#helpers/aeronfly/relay'
import { getAeronflyDirectTransport } from '#services/aeronfly/transport'

export type AeronflyRelayForwardHttpResponse = {
  status: number
  body: unknown
}

function readHeader(headers: Record<string, unknown> | undefined, name: string): string | null {
  const value = headers?.[name.toLowerCase()] ?? headers?.[name]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function asBody(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

export async function handleAeronflyRelayForwardRequest(input: {
  headers?: Record<string, unknown>
  payload: {
    method: 'GET' | 'POST'
    url: string
    body?: Record<string, unknown>
  }
}): Promise<AeronflyRelayForwardHttpResponse> {
  if (!(await isAeronflyRelayEnabled())) {
    return {
      status: 503,
      body: {
        error: 'AeronFly relay is disabled. Enable it under Admin → System settings → AeronFly.',
      },
    }
  }

  if (!(await isAeronflyRelayServerEnabled())) {
    return {
      status: 503,
      body: {
        error: 'This host is a relay client. Leave relay host empty on the staging relay server.',
      },
    }
  }

  const secret = await aeronflyRelaySecret()
  const provided = readHeader(input.headers, AERONFLY_RELAY_SECRET_HEADER)
  if (!secret || provided !== secret) {
    return { status: 401, body: { error: 'Invalid relay secret' } }
  }

  let url: string
  try {
    url = assertAeronflyRelayTargetUrl(input.payload.url)
  } catch (error) {
    return {
      status: 400,
      body: { error: error instanceof Error ? error.message : 'Invalid AeronFly url' },
    }
  }

  const credentials = await resolveAeronflyCredentials()
  if (!credentials.hasClientId || !credentials.hasClientSecret) {
    return {
      status: 503,
      body: { error: 'AeronFly credentials are not configured on the relay host.' },
    }
  }

  const headers = {
    'client-Id': credentials.clientId,
    'client-secret': credentials.clientSecret,
    'Content-Type': 'application/json',
  }
  const body = asBody(input.payload.body)
  const started = Date.now()
  let httpStatus: number | null = null
  let responseBody: unknown = null
  let outcome = 'error'
  let errorMessage: string | null = null

  try {
    const transport = getAeronflyDirectTransport()
    const response =
      input.payload.method === 'GET'
        ? await (transport.get
            ? transport.get(url, headers, 45_000)
            : Promise.reject(new Error('AeronFly GET transport is not available.')))
        : await transport.post(url, headers, body, 45_000)
    httpStatus = response.status
    responseBody = response.body
    outcome = response.status >= 200 && response.status < 300 ? 'ok' : 'http_error'
    if (outcome !== 'ok') {
      errorMessage = publicVendorMessage(response.body)
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Relay forward failed'
    outcome = error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'error'
    logger.error({ err: error }, `[aeronfly-relay] ${errorMessage}`)
  }

  await AeronflyApiLog.create({
    userId: null,
    product: 'relay',
    endpoint: 'relay_forward',
    clientReferenceId: typeof body.client_referenceId === 'string' ? body.client_referenceId : null,
    traceId: null,
    httpStatus,
    durationMs: Date.now() - started,
    outcome,
    requestPayload: redactAeronflyPayload({
      method: input.payload.method,
      url,
      body,
      relayHost: await aeronflyRelayHost(),
    }),
    responsePayload: redactAeronflyPayload(responseBody),
    errorMessage,
  }).catch(() => undefined)

  if (httpStatus === null) {
    return { status: 502, body: { error: errorMessage ?? 'Relay forward failed' } }
  }

  return { status: httpStatus, body: responseBody }
}
