export const FlightBookingStatus = {
  initiated: 'initiated',
  ticketed: 'ticketed',
  failed: 'failed',
  awaiting: 'awaiting',
  cancelPending: 'cancel_pending',
  cancelled: 'cancelled',
} as const

export type FlightBookingStatusValue =
  (typeof FlightBookingStatus)[keyof typeof FlightBookingStatus]
