import { Agent, fetch as undiciFetch } from 'undici'
import {
  forwardAeronflyViaRelay,
  isAeronflyRelayClientEnabled,
  missingAeronflyRelayClientSettings,
  aeronflyRelayIncompleteMessage,
} from '#helpers/aeronfly/relay'

export type AeronflyHttpResult = {
  status: number
  body: unknown
}

export type AeronflyTransport = {
  post(
    url: string,
    headers: Record<string, string>,
    body: Record<string, unknown>,
    timeoutMs: number
  ): Promise<AeronflyHttpResult>
  get?(url: string, headers: Record<string, string>, timeoutMs: number): Promise<AeronflyHttpResult>
}

const ipv4Agent = new Agent({ connect: { family: 4 } })

async function parseResponse(response: { text: () => Promise<string>; status: number }) {
  const text = await response.text()
  let parsed: unknown = text
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = { message: text }
  }
  return { status: response.status, body: parsed }
}

async function fetchTransport(
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number
): Promise<AeronflyHttpResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await undiciFetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
      dispatcher: ipv4Agent,
    })
    return parseResponse(response)
  } finally {
    clearTimeout(timer)
  }
}

async function fetchGetTransport(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<AeronflyHttpResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await undiciFetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
      dispatcher: ipv4Agent,
    })
    return parseResponse(response)
  } finally {
    clearTimeout(timer)
  }
}

async function relayAwarePost(
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
  timeoutMs: number
): Promise<AeronflyHttpResult> {
  const missing = await missingAeronflyRelayClientSettings()
  if (missing.length > 0) {
    throw new Error(aeronflyRelayIncompleteMessage(missing))
  }
  if (await isAeronflyRelayClientEnabled()) {
    return forwardAeronflyViaRelay({ method: 'POST', url, body, timeoutMs })
  }
  return fetchTransport(url, headers, body, timeoutMs)
}

async function relayAwareGet(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<AeronflyHttpResult> {
  const missing = await missingAeronflyRelayClientSettings()
  if (missing.length > 0) {
    throw new Error(aeronflyRelayIncompleteMessage(missing))
  }
  if (await isAeronflyRelayClientEnabled()) {
    return forwardAeronflyViaRelay({ method: 'GET', url, timeoutMs })
  }
  return fetchGetTransport(url, headers, timeoutMs)
}

const defaultDirectTransport: AeronflyTransport = { post: fetchTransport, get: fetchGetTransport }
const defaultClientTransport: AeronflyTransport = { post: relayAwarePost, get: relayAwareGet }

let transport: AeronflyTransport = defaultClientTransport
let directTransport: AeronflyTransport = defaultDirectTransport

export function getAeronflyTransport(): AeronflyTransport {
  return transport
}

export function getAeronflyDirectTransport(): AeronflyTransport {
  return directTransport
}

export function setAeronflyTransport(next: AeronflyTransport) {
  transport = next
}

export function setAeronflyDirectTransport(next: AeronflyTransport) {
  directTransport = next
}

export function resetAeronflyTransport() {
  transport = defaultClientTransport
  directTransport = defaultDirectTransport
}

export function blockAeronflyTransportForTests() {
  const blocked: AeronflyTransport = {
    async post() {
      throw new Error('Live AeronFly calls are forbidden in tests.')
    },
    async get() {
      throw new Error('Live AeronFly calls are forbidden in tests.')
    },
  }
  transport = blocked
  directTransport = blocked
}
