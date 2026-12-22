import vine from '@vinejs/vine'
import { FlightBookingStatus } from '#constants/flights/booking_status'

const bookingStatuses = [
  FlightBookingStatus.initiated,
  FlightBookingStatus.ticketed,
  FlightBookingStatus.failed,
  FlightBookingStatus.awaiting,
  FlightBookingStatus.cancelPending,
  FlightBookingStatus.cancelled,
] as const

export const flightReportFilterValidator = vine.create({
  status: vine.enum(bookingStatuses).optional(),
  dateFrom: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  dateTo: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  reference: vine.string().trim().maxLength(64).optional(),
})
