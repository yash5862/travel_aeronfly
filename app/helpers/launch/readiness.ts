import { existsSync, readFileSync } from 'node:fs'
import { resolveAeronflyFlightBase } from '#helpers/aeronfly/host'

export const VENDOR_ANSWERS_RELATIVE_PATH = 'docs/flights/vendor-answers.md'

const UAT_HOST = 'uat.aeronfly.com'

export type LaunchReadinessInput = {
  clientId?: string | null
  clientSecret?: string | null
  baseUrl?: string | null
  allowProduction: boolean
  vendorAnswersPresent: boolean
}

export type LaunchReadiness = {
  ready: boolean
  statusLabel: 'Ready' | 'Not ready'
  host: string | null
  hostError: string | null
  hostIsUat: boolean
  credentialsPresent: boolean
  hasClientId: boolean
  hasClientSecret: boolean
  productionBlocked: boolean
  vendorQuestionsOpen: boolean
  reasons: string[]
}

export function vendorAnswersPresent(answersPath: string): boolean {
  if (!existsSync(answersPath)) {
    return false
  }

  return readFileSync(answersPath, 'utf8').trim().length > 0
}

function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

export function evaluateLaunchReadiness(input: LaunchReadinessInput): LaunchReadiness {
  const clientId = input.clientId?.trim() ?? ''
  const clientSecret = input.clientSecret?.trim() ?? ''
  const hasClientId = Boolean(clientId)
  const hasClientSecret = Boolean(clientSecret)
  const credentialsPresent = hasClientId && hasClientSecret
  const explicitBaseUrl = input.baseUrl?.trim() || null
  const allowProduction = input.allowProduction === true
  const productionBlocked = !allowProduction
  const vendorQuestionsOpen = !input.vendorAnswersPresent
  const reasons: string[] = []

  let host: string | null = null
  let hostError: string | null = null
  let hostIsUat = false
  let hostAllowed = false

  try {
    host = resolveAeronflyFlightBase({
      baseUrl: explicitBaseUrl,
      allowProduction,
    })
    hostIsUat = hostnameOf(host) === UAT_HOST
    if (hostIsUat) {
      hostAllowed = true
    } else if (allowProduction && explicitBaseUrl) {
      hostAllowed = true
    } else {
      hostError =
        'Launch requires the AeronFly UAT host unless production is explicitly allowed with a written production URL.'
    }
  } catch (error) {
    hostError = error instanceof Error ? error.message : 'AeronFly host is not allowed.'
  }

  if (!credentialsPresent) {
    reasons.push('AeronFly credentials are missing.')
  }

  if (!hostAllowed) {
    reasons.push(hostError ?? 'AeronFly host is blocked or is not the UAT host.')
  }

  if (vendorQuestionsOpen) {
    reasons.push('Vendor open questions are unanswered.')
  }

  const ready = reasons.length === 0

  return {
    ready,
    statusLabel: ready ? 'Ready' : 'Not ready',
    host,
    hostError,
    hostIsUat,
    credentialsPresent,
    hasClientId,
    hasClientSecret,
    productionBlocked,
    vendorQuestionsOpen,
    reasons,
  }
}

export function formatLaunchReadinessReport(readiness: LaunchReadiness): string {
  const lines = [
    'Latrix Travel launch check',
    `Ready: ${readiness.ready ? 'yes' : 'no'}`,
    `Host: ${readiness.host ?? 'blocked'}`,
    `Host UAT: ${readiness.hostIsUat ? 'yes' : 'no'}`,
    `Credentials: ${readiness.credentialsPresent ? 'present' : 'missing'}`,
    `Client id: ${readiness.hasClientId ? 'present' : 'missing'}`,
    `Client secret: ${readiness.hasClientSecret ? 'present' : 'missing'}`,
    `Production blocked: ${readiness.productionBlocked ? 'yes' : 'no'}`,
    `Vendor questions: ${readiness.vendorQuestionsOpen ? 'open' : 'answered'}`,
  ]

  if (readiness.hostError) {
    lines.push(`Host error: ${readiness.hostError}`)
  }

  if (readiness.reasons.length > 0) {
    lines.push('Reasons:')
    for (const reason of readiness.reasons) {
      lines.push(`- ${reason}`)
    }
  }

  lines.push(readiness.ready ? 'Result: READY' : 'Result: NOT READY')
  return lines.join('\n')
}
