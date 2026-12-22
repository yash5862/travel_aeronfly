export const TravelBookingStatus = {
  initiated: 'initiated',
  confirmed: 'confirmed',
  failed: 'failed',
  awaiting: 'awaiting',
  cancelPending: 'cancel_pending',
  cancelled: 'cancelled',
} as const

export type TravelBookingStatusValue =
  (typeof TravelBookingStatus)[keyof typeof TravelBookingStatus]
