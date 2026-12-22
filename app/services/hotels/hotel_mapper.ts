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

export type HotelLocation = {
  id: string
  type: string
  name: string
  code: string
}

export type HotelResult = {
  hotelCode: string
  hotelName: string
  address: string
  starRating: number | null
  totalPaise: number | null
}

export type HotelRoom = {
  reservationCode: string
  roomName: string
  totalPaise: number | null
}

export function mapHotelLocations(payload: unknown): HotelLocation[] {
  const body = asRecord(payload)
  const rows = Array.isArray(body?.data) ? body.data : []
  return rows
    .map((row) => {
      const record = asRecord(row)
      if (!record) {
        return null
      }
      const id = asString(record.id)
      if (!id) {
        return null
      }
      return {
        id,
        type: asString(record.type) || 'city',
        name: asString(record.name),
        code: asString(record.code),
      }
    })
    .filter((row): row is HotelLocation => row !== null)
}

export function mapHotelSearch(payload: unknown): {
  status: string
  message: string
  traceId: string | null
  searchStatus: string
  results: HotelResult[]
} {
  const body = asRecord(payload)
  const details = Array.isArray(body?.search_details) ? body.search_details : []
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    traceId: asString(body?.trace_id) || null,
    searchStatus: asString(body?.search_status),
    results: details
      .map((row) => {
        const record = asRecord(row)
        if (!record) {
          return null
        }
        const hotelCode = asString(record.hotel_code)
        if (!hotelCode) {
          return null
        }
        return {
          hotelCode,
          hotelName: asString(record.hotel_name),
          address: asString(record.address),
          starRating: asNumber(record.star_rating),
          totalPaise: fareTotalPaise(record.rate),
        }
      })
      .filter((row): row is HotelResult => row !== null),
  }
}

export function hotelSearchUsable(mapped: ReturnType<typeof mapHotelSearch>): boolean {
  return (
    Boolean(mapped.traceId) && (mapped.results.length > 0 || mapped.searchStatus === 'completed')
  )
}

export function mapHotelRooms(payload: unknown): {
  status: string
  message: string
  hotelCode: string
  hotelName: string
  rooms: HotelRoom[]
} {
  const body = asRecord(payload)
  const details = Array.isArray(body?.room_details) ? body.room_details : []
  const first = asRecord(details[0])
  const rooms = Array.isArray(first?.rooms) ? first.rooms : []
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    hotelCode: asString(first?.hotel_code),
    hotelName: asString(first?.hotel_name),
    rooms: rooms
      .map((row) => {
        const record = asRecord(row)
        if (!record) {
          return null
        }
        const reservationCode = asString(record.reservation_code)
        if (!reservationCode) {
          return null
        }
        return {
          reservationCode,
          roomName: asString(record.room_name),
          totalPaise: rupeesToPaise(record.total_fare),
        }
      })
      .filter((row): row is HotelRoom => row !== null),
  }
}

export function mapHotelPreBook(payload: unknown): {
  status: string
  message: string
  reservationCode: string | null
  netAmount: number | null
  netPaise: number | null
  packagedFare: boolean
  packagedDetailsRequired: boolean
} {
  const body = asRecord(payload)
  const details = Array.isArray(body?.pre_book_details) ? body.pre_book_details : []
  const first = asRecord(details[0])
  const rooms = Array.isArray(first?.rooms) ? first.rooms : []
  const room = asRecord(rooms[0])
  const validation = asRecord(body?.booking_validation)
  const netAmount = asNumber(room?.net_amount)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    reservationCode: asString(room?.reservation_code) || null,
    netAmount,
    netPaise: rupeesToPaise(netAmount),
    packagedFare: validation?.packaged_fare === true,
    packagedDetailsRequired: validation?.packaged_details_required === true,
  }
}

export function mapHotelBook(payload: unknown): {
  status: string
  message: string
  bookingId: string | null
  confirmed: boolean
  priceChanged: boolean
} {
  const details = asRecord(asRecord(payload)?.booking_details)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    bookingId: asString(details?.booking_id) || null,
    confirmed: details?.confirm_booking === true,
    priceChanged: details?.price_changed === true,
  }
}

export function mapHotelBookingDetails(payload: unknown): {
  status: string
  message: string
  bookingId: string | null
  confirmed: boolean
} {
  const details = asRecord(asRecord(payload)?.booking_details)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    bookingId: asString(details?.booking_id) || null,
    confirmed: details?.confirm_booking === true,
  }
}

export function mapHotelCancel(payload: unknown): {
  status: string
  message: string
  requestId: string | null
  cancelStatus: string | null
  refundPaise: number | null
} {
  const details = asRecord(asRecord(payload)?.cancellation_details) ?? vendorData(payload)
  return {
    status: vendorStatus(payload),
    message: vendorMessage(payload),
    requestId: asString(details?.cancel_id) || null,
    cancelStatus: asString(details?.cancel_status) || null,
    refundPaise: rupeesToPaise(details?.refunded_amount),
  }
}
