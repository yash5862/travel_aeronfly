import { DateTime } from 'luxon'

export function travelSearchDates() {
  const today = DateTime.now().setZone('Asia/Kolkata')
  return {
    departureDate: today.plus({ days: 1 }).toISODate() ?? '',
    returnDate: today.plus({ days: 2 }).toISODate() ?? '',
    checkinDate: today.plus({ days: 1 }).toISODate() ?? '',
    checkoutDate: today.plus({ days: 2 }).toISODate() ?? '',
  }
}
