import {
  asRecord,
  asString,
  fareTotalPaise,
  vendorData,
  vendorMessage,
  vendorStatus,
} from '#services/travel/payload'
import { rupeesToPaise } from '#helpers/money/paise'

export type TransferResult = {
  token: string
  vehicleId: string
  vehicleType: string
  totalPaise: number | null
}

export function mapTransferSearch(payload: unknown): {
  status: string
  message: string
  traceId: string | null
  results: TransferResult[]
} {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.search_results) ? data.search_results : []
  const results: TransferResult[] = []
  for (const row of rows) {
    const record = asRecord(row)
    if (!record) {
      continue
    }
    const token = asString(record.token)
    const vehicles = Array.isArray(record.vehicles) ? record.vehicles : []
    const vehicle = asRecord(vehicles[0])
    const vehicleId = asString(vehicle?.vehicle_id)
    if (!token || !vehicleId) {
      continue
    }
    results.push({
      token,
      vehicleId,
      vehicleType: asString(vehicle?.vehicle_type) || asString(record.vehicle_type),
      totalPaise: fareTotalPaise(vehicle?.fare),
    })
  }
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    traceId: asString(data?.trace_id) || null,
    results,
  }
}

export function mapTransferBook(payload: unknown): {
  status: string
  message: string
  bookingId: string | null
  confirmed: boolean
} {
  const data = vendorData(payload)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    bookingId: asString(data?.booking_id) || null,
    confirmed: data?.booking_confirmed === true,
  }
}

export function mapTransferCancel(payload: unknown): {
  status: string
  message: string
  requestId: string | null
  cancelStatus: string | null
  refundPaise: number | null
} {
  const data = vendorData(payload)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    requestId: asString(data?.request_id) || null,
    cancelStatus: asString(data?.cancel_status) || null,
    refundPaise: rupeesToPaise(data?.refunded_amount),
  }
}
