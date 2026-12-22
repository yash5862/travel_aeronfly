import {
  asNumber,
  asRecord,
  asString,
  fareTotalPaise,
  vendorData,
  vendorMessage,
  vendorStatus,
} from '#services/travel/payload'
import { rupeesToPaise } from '#helpers/money/paise'

export type BusResult = {
  token: string
  travelName: string
  busType: string
  departureTime: string
  arrivalTime: string
  totalPaise: number | null
}

export function mapBusSearch(payload: unknown): {
  status: string
  message: string
  traceId: string | null
  results: BusResult[]
} {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.search_result) ? data.search_result : []
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    traceId: asString(data?.trace_id) || null,
    results: rows
      .map((row) => {
        const record = asRecord(row)
        if (!record) {
          return null
        }
        const token = asString(record.token)
        if (!token) {
          return null
        }
        return {
          token,
          travelName: asString(record.travel_name),
          busType: asString(record.bus_type),
          departureTime: asString(record.departure_time),
          arrivalTime: asString(record.arrival_time),
          totalPaise: fareTotalPaise(record.fare),
        }
      })
      .filter((row): row is BusResult => row !== null),
  }
}

export function mapBusSeats(
  payload: unknown
): Array<{ seatNo: string; status: string; totalPaise: number | null }> {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.seat_layout) ? data.seat_layout : []
  return rows
    .map((row) => {
      const record = asRecord(row)
      if (!record) {
        return null
      }
      const seatNo = asString(record.seat_no)
      if (!seatNo) {
        return null
      }
      return {
        seatNo,
        status: asString(record.seat_status),
        totalPaise: fareTotalPaise(record.fare) ?? rupeesToPaise(record.seat_fare),
      }
    })
    .filter(
      (row): row is { seatNo: string; status: string; totalPaise: number | null } => row !== null
    )
}

export function mapBusBoarding(payload: unknown): {
  boarding: Array<{ id: string; name: string }>
  dropping: Array<{ id: string; name: string }>
} {
  const data = vendorData(payload)
  const boardingRows = Array.isArray(data?.boarding_point_details)
    ? data.boarding_point_details
    : []
  const droppingRows = Array.isArray(data?.dropping_point_details)
    ? data.dropping_point_details
    : []
  return {
    boarding: boardingRows
      .map((row) => {
        const record = asRecord(row)
        const id = asString(record?.boarding_point_id)
        return id ? { id, name: asString(record?.boarding_point_name) } : null
      })
      .filter((row): row is { id: string; name: string } => row !== null),
    dropping: droppingRows
      .map((row) => {
        const record = asRecord(row)
        const id = asString(record?.dropping_point_id)
        return id ? { id, name: asString(record?.dropping_point_name) } : null
      })
      .filter((row): row is { id: string; name: string } => row !== null),
  }
}

export function mapBusBook(payload: unknown): {
  status: string
  message: string
  bookingId: string | null
  pnr: string | null
  bookingStatus: string
} {
  const data = vendorData(payload)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    bookingId: asString(data?.booking_id) || null,
    pnr: asString(data?.pnr) || null,
    bookingStatus: asString(data?.booking_status),
  }
}

export function mapBusCancel(payload: unknown): {
  status: string
  message: string
  requestId: string | null
  requestStatus: string | null
  refundPaise: number | null
} {
  const data = vendorData(payload)
  const rows = Array.isArray(data?.cancellation_details) ? data.cancellation_details : []
  const first = asRecord(rows[0]) ?? data
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    requestId: asString(first?.request_id) || null,
    requestStatus: asString(first?.request_status) || asString(first?.cancel_status) || null,
    refundPaise: rupeesToPaise(first?.refunded_amount),
  }
}

export function selectedSeatPaise(
  seats: Array<{ seatNo: string; totalPaise: number | null }>,
  seatNo: string
): number | null {
  return seats.find((seat) => seat.seatNo === seatNo)?.totalPaise ?? null
}

export function asPositiveInt(value: unknown): number | null {
  const parsed = asNumber(value)
  if (parsed === null || !Number.isInteger(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}
