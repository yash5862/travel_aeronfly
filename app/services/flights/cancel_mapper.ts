import { rupeesToPaise } from '#helpers/money/paise'

const PENDING_CANCEL_STATUSES = new Set(['unassigned', 'pending', 'acknowledged'])

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function resultRecords(payload: unknown): Array<Record<string, unknown>> {
  const body = asRecord(payload)
  if (!body) {
    return []
  }
  const records = [body]
  const result = body.result
  const resultObject = asRecord(result)
  if (resultObject) {
    records.push(resultObject)
  }
  if (Array.isArray(result)) {
    for (const row of result) {
      const record = asRecord(row)
      if (record) {
        records.push(record)
      }
    }
  }
  return records
}

function pickField(payload: unknown, keys: string[]): unknown {
  for (const record of resultRecords(payload)) {
    for (const key of keys) {
      if (record[key] !== undefined && record[key] !== null && record[key] !== '') {
        return record[key]
      }
    }
  }
  return null
}

function asRequestId(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim()
  }
  return null
}

export function numericRefundPaise(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return rupeesToPaise(value)
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return rupeesToPaise(parsed)
    }
  }
  return null
}

export function mapCancellationCharges(payload: unknown): {
  status: string
  message: string
  cancellationChargesPaise: number | null
  quotedRefundPaise: number | null
} {
  const body = asRecord(payload)
  return {
    status: asString(body?.status),
    message: asString(body?.message),
    cancellationChargesPaise: numericRefundPaise(
      pickField(payload, ['cancellation_charges', 'cancellationCharges'])
    ),
    quotedRefundPaise: numericRefundPaise(pickField(payload, ['refund_amount', 'refundAmount'])),
  }
}

export function mapCancelResult(payload: unknown): {
  status: string
  message: string
  requestId: string | null
  requestStatus: string | null
} {
  const body = asRecord(payload)
  return {
    status: asString(body?.status),
    message: asString(body?.message),
    requestId: asRequestId(pickField(payload, ['request_id', 'requestId'])),
    requestStatus: asString(pickField(payload, ['request_status', 'requestStatus'])) || null,
  }
}

export function mapCancellationStatus(payload: unknown): {
  status: string
  message: string
  requestStatus: string | null
  refundPaise: number | null
} {
  const body = asRecord(payload)
  return {
    status: asString(body?.status),
    message: asString(body?.message),
    requestStatus: asString(pickField(payload, ['request_status', 'requestStatus'])) || null,
    refundPaise: numericRefundPaise(pickField(payload, ['refund_amount', 'refundAmount'])),
  }
}

export function isPendingCancelRequestStatus(status: string | null): boolean {
  if (!status) {
    return true
  }
  return PENDING_CANCEL_STATUSES.has(status.trim().toLowerCase())
}

export function cancelAccepted(mapped: { status: string; requestId: string | null }): boolean {
  if (!mapped.requestId) {
    return false
  }
  if (mapped.status && mapped.status !== 'SUCCESS') {
    return false
  }
  return true
}

export function confirmedCancelRefund(mapped: {
  requestStatus: string | null
  refundPaise: number | null
}): boolean {
  return mapped.refundPaise !== null && !isPendingCancelRequestStatus(mapped.requestStatus)
}

export function cappedRefundPaise(confirmedPaise: number, debitPaise: number): number {
  return Math.max(0, Math.min(confirmedPaise, debitPaise))
}
