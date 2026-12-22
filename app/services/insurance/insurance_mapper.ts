import {
  asRecord,
  asString,
  fareTotalPaise,
  vendorData,
  vendorMessage,
  vendorStatus,
} from '#services/travel/payload'
import { rupeesToPaise } from '#helpers/money/paise'

export type InsuranceResult = {
  token: string
  totalPaise: number | null
}

export function mapInsuranceSearch(payload: unknown): {
  status: string
  message: string
  traceId: string | null
  results: InsuranceResult[]
} {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.result) ? data.result : []
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    traceId: asString(data?.trace_id) || null,
    results: rows
      .map((row) => {
        const record = asRecord(row)
        const token = asString(record?.token)
        if (!token) {
          return null
        }
        return {
          token,
          totalPaise: fareTotalPaise(record?.fare),
        }
      })
      .filter((row): row is InsuranceResult => row !== null),
  }
}

export function mapInsuranceBook(payload: unknown): {
  status: string
  message: string
  bookingId: string | null
} {
  const data = vendorData(payload)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    bookingId: asString(data?.booking_id) || null,
  }
}

export function mapInsuranceCancel(payload: unknown): {
  status: string
  message: string
  requestId: string | null
  cancelStatus: string | null
  refundPaise: number | null
} {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.cancellation_details) ? data.cancellation_details : []
  const first = asRecord(rows[0])
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    requestId: asString(first?.request_id) || null,
    cancelStatus: asString(first?.cancellation_status) || null,
    refundPaise: rupeesToPaise(data?.total_refunded_amount ?? first?.refunded_amount),
  }
}
