export const AERONFLY_FLIGHT_PATHS = {
  search: 'search',
  fareRule: 'fare_rule',
  fareQuote: 'fare_quote',
  book: 'book',
  ticket: 'ticket',
  fetchBookings: 'fetch_bookings',
  cancellationCharges: 'cancellation_charges',
  cancel: 'cancel',
  cancellationStatus: 'cancellation_status',
} as const

export type AeronflyFlightPath = (typeof AERONFLY_FLIGHT_PATHS)[keyof typeof AERONFLY_FLIGHT_PATHS]
