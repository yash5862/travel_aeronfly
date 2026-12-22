import { rupeesToPaise } from '#helpers/money/paise'

export type FlightSearchResult = {
  id: string
  token: string
  airlineCode: string
  airlineName: string
  flightNumber: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  duration: string
  stops: number
  refundable: boolean
  isLcc: boolean
  fareOption: string
  totalPaise: number | null
  currency: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function firstSegment(result: Record<string, unknown>) {
  const segments = Array.isArray(result.segments) ? result.segments : []
  return asRecord(segments[0])
}

function lastSegment(result: Record<string, unknown>) {
  const segments = Array.isArray(result.segments) ? result.segments : []
  return asRecord(segments[segments.length - 1])
}

export function mapSearchResults(payload: unknown): {
  traceId: string | null
  status: string
  message: string
  results: FlightSearchResult[]
} {
  const body = asRecord(payload)
  const rows = Array.isArray(body?.result) ? body.result : []
  const results: FlightSearchResult[] = []

  for (const row of rows) {
    const flight = asRecord(row)
    if (!flight) continue
    const options = Array.isArray(flight.fare_options) ? flight.fare_options : []
    const first = firstSegment(flight)
    const last = lastSegment(flight)
    const origin = asRecord(first?.origin)
    const destination = asRecord(last?.destination)
    const segments = Array.isArray(flight.segments) ? flight.segments : []

    for (const option of options) {
      const fareOption = asRecord(option)
      const token = asString(fareOption?.token)
      if (!token) continue
      const fare = asRecord(fareOption?.fare)
      results.push({
        id: `${asString(flight.flight_unique_id) || token}:${token}`,
        token,
        airlineCode: asString(first?.airline_code) || asString(flight.airlinecode),
        airlineName: asString(first?.airline_name) || asString(flight.source),
        flightNumber: asString(first?.flight_number),
        origin: asString(origin?.airport_code),
        destination: asString(destination?.airport_code),
        departureTime: asString(origin?.departure_time),
        arrivalTime: asString(destination?.arrival_time),
        duration: asString(first?.duration),
        stops: Math.max(segments.length - 1, 0),
        refundable: fareOption?.refundable === true,
        isLcc: fareOption?.is_lcc === true,
        fareOption: asString(fareOption?.fare_option),
        totalPaise: rupeesToPaise(fare?.total_amount),
        currency: asString(fare?.currency) || 'INR',
      })
    }
  }

  return {
    traceId: asString(body?.trace_id) || null,
    status: asString(body?.status),
    message: asString(body?.message),
    results,
  }
}

export function mapFareQuote(payload: unknown): {
  traceId: string | null
  priceChanged: boolean
  token: string | null
  quotedPaise: number | null
  currency: string | null
  status: string
  message: string
  isLcc: boolean
  passportRequiredAtBook: boolean
  passportRequiredAtTicket: boolean
} {
  const body = asRecord(payload)
  const rows = Array.isArray(body?.result) ? body.result : []
  const first = asRecord(rows[0])
  const fare = asRecord(first?.fare)

  return {
    traceId: asString(body?.trace_id) || null,
    priceChanged: body?.price_changed === true,
    token: asString(first?.token) || null,
    quotedPaise: rupeesToPaise(fare?.total_amount),
    currency: asString(fare?.currency) || null,
    status: asString(body?.status),
    message: asString(body?.message),
    isLcc: first?.is_lcc === true,
    passportRequiredAtBook: first?.passport_required_at_book === true,
    passportRequiredAtTicket: first?.passport_required_at_ticket === true,
  }
}

export function mapTicketResult(payload: unknown): {
  status: string
  message: string
  priceChanged: boolean
  pnr: string | null
  bookingId: string | null
  ticketStatus: string | null
} {
  const body = asRecord(payload)
  const result = asRecord(body?.result)
  const bookingId = result?.booking_id
  return {
    status: asString(body?.status),
    message: asString(body?.message),
    priceChanged: result?.price_changed === true || body?.price_changed === true,
    pnr: asString(result?.pnr) || null,
    bookingId:
      typeof bookingId === 'number' || typeof bookingId === 'string' ? String(bookingId) : null,
    ticketStatus: asString(result?.ticket_status) || null,
  }
}

export type FetchBookingPassenger = {
  ticket: string | null
}

export function mapFetchBookings(payload: unknown): {
  status: string
  message: string
  pnr: string | null
  bookingId: string | null
  passengers: FetchBookingPassenger[]
} {
  const body = asRecord(payload)
  const result = asRecord(body?.result)
  const bookingId = result?.booking_id
  const rows = Array.isArray(result?.passengers) ? result.passengers : []

  return {
    status: asString(body?.status),
    message: asString(body?.message),
    pnr: asString(result?.pnr) || null,
    bookingId:
      typeof bookingId === 'number' || typeof bookingId === 'string' ? String(bookingId) : null,
    passengers: rows.map((row) => {
      const passenger = asRecord(row)
      return { ticket: asString(passenger?.ticket) || null }
    }),
  }
}

export function fetchTicketOutcome(mapped: {
  status: string
  pnr: string | null
}): 'issued' | 'not_issued' | 'unclear' {
  if (mapped.status === 'SUCCESS' && mapped.pnr) {
    return 'issued'
  }
  if (mapped.status === 'FAILED') {
    return 'not_issued'
  }
  return 'unclear'
}

export function fareRuleText(payload: unknown): string {
  const body = asRecord(payload)
  const rows = Array.isArray(body?.result) ? body.result : []
  return rows
    .map((row) => asString(asRecord(row)?.fare_rules))
    .filter(Boolean)
    .join('\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
