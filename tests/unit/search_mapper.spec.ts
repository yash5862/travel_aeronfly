import { test } from '@japa/runner'
import {
  fareRuleText,
  fetchTicketOutcome,
  mapFareQuote,
  mapFetchBookings,
  mapSearchResults,
} from '#services/flights/search_mapper'
import {
  fareQuoteSuccess,
  fareRuleSuccess,
  fetchBookingsFailed,
  fetchBookingsSuccess,
  fetchBookingsSuccessWithoutPnr,
  searchSuccess,
} from '../fixtures/aeronfly.js'

test.group('Search mapper', () => {
  test('maps search fares to paise and keeps the vendor token', ({ assert }) => {
    const mapped = mapSearchResults(searchSuccess)
    assert.equal(mapped.traceId, searchSuccess.trace_id)
    assert.equal(mapped.results[0]?.token, 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW')
    assert.equal(mapped.results[0]?.totalPaise, 711600)
  })

  test('maps a changed fare quote to paise', ({ assert }) => {
    const mapped = mapFareQuote(fareQuoteSuccess)
    assert.isTrue(mapped.priceChanged)
    assert.equal(mapped.quotedPaise, 785200)
  })

  test('strips fare rule markup for display', ({ assert }) => {
    assert.equal(fareRuleText(fareRuleSuccess), 'Non refundable')
  })

  test('maps fetch bookings PNR, vendor id, and passenger tickets', ({ assert }) => {
    const mapped = mapFetchBookings(fetchBookingsSuccess)
    assert.equal(mapped.status, 'SUCCESS')
    assert.equal(mapped.pnr, '859A5U')
    assert.equal(mapped.bookingId, '1995801')
    assert.equal(mapped.passengers[0]?.ticket, '1234567890123')
    assert.equal(fetchTicketOutcome(mapped), 'issued')
  })

  test('treats vendor FAILED as not issued and SUCCESS without PNR as unclear', ({ assert }) => {
    assert.equal(fetchTicketOutcome(mapFetchBookings(fetchBookingsFailed)), 'not_issued')
    assert.equal(fetchTicketOutcome(mapFetchBookings(fetchBookingsSuccessWithoutPnr)), 'unclear')
    assert.equal(fetchTicketOutcome({ status: 'PENDING', pnr: null }), 'unclear')
  })
})
