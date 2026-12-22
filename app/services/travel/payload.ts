import { rupeesToPaise } from '#helpers/money/paise'

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function asString(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return ''
}

export function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return null
}

export function vendorData(payload: unknown): Record<string, unknown> | null {
  const body = asRecord(payload)
  if (!body) {
    return null
  }
  return asRecord(body.data) ?? body
}

export function vendorStatus(payload: unknown): string {
  return asString(asRecord(payload)?.status)
}

export function vendorMessage(payload: unknown): string {
  return asString(asRecord(payload)?.message)
}

export function fareTotalPaise(fare: unknown): number | null {
  const record = asRecord(fare)
  if (!record) {
    return rupeesToPaise(fare)
  }
  return rupeesToPaise(record.total_amount ?? record.total_fare ?? record.net_amount)
}

export const PENDING_CANCEL_STATUSES = new Set(['unassigned', 'pending', 'acknowledged'])

export function isPendingCancelStatus(status: string | null): boolean {
  if (!status) {
    return true
  }
  return PENDING_CANCEL_STATUSES.has(status.trim().toLowerCase())
}

export function productCancelAccepted(mapped: {
  status: string
  requestId: string | null
}): boolean {
  if (!mapped.requestId) {
    return false
  }
  if (mapped.status && mapped.status !== 'SUCCESS') {
    return false
  }
  return true
}

export function isVendorFailed(status: string): boolean {
  return status === 'FAILED'
}

export function cappedRefundPaise(confirmedPaise: number, debitPaise: number): number {
  return Math.max(0, Math.min(confirmedPaise, debitPaise))
}
