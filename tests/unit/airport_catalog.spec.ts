import { test } from '@japa/runner'
import { airportByIata, searchAirports } from '#helpers/flights/airport_catalog'
import { travelSearchDates } from '#helpers/travel/search_dates'

test.group('Airport catalog', () => {
  test('returns popular airports for an empty query', ({ assert }) => {
    const airports = searchAirports('')
    assert.isAbove(airports.length, 0)
    assert.isTrue(airports.every((airport) => airport.popular))
    assert.equal(airports[0]?.iata, 'DEL')
  })

  test('matches city, airport name, and IATA', ({ assert }) => {
    assert.equal(searchAirports('mumbai')[0]?.iata, 'BOM')
    assert.equal(searchAirports('DEL')[0]?.iata, 'DEL')
    assert.equal(searchAirports('heathrow')[0]?.iata, 'LHR')
    assert.isNull(airportByIata('ZZZ'))
    assert.equal(airportByIata('bom')?.city, 'Mumbai')
  })

  test('defaults travel dates in Asia/Kolkata', ({ assert }) => {
    const dates = travelSearchDates()
    assert.match(dates.departureDate, /^\d{4}-\d{2}-\d{2}$/)
    assert.match(dates.returnDate, /^\d{4}-\d{2}-\d{2}$/)
    assert.notEqual(dates.departureDate, dates.returnDate)
  })
})
