import FlightSearch from '#models/flight_search'
import FlightQuote from '#models/flight_quote'
import AeronflyClient, { AeronflyConfigError } from '#services/aeronfly/aeronfly_client'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import { fareRuleText, mapFareQuote, mapSearchResults } from '#services/flights/search_mapper'
import type { Infer } from '@vinejs/vine/types'
import type { flightSearchValidator } from '#validators/flights/search'

type SearchInput = Infer<typeof flightSearchValidator>

const client = new AeronflyClient()

export default class FlightSearchService {
  async search(userId: number, input: SearchInput) {
    if (input.origin === input.destination) {
      throw new Error('Origin and destination must be different.')
    }
    if (input.infants > input.adults) {
      throw new Error('Infants cannot exceed adults.')
    }
    if (input.journeyType === 'return' && !input.returnDate) {
      throw new Error('Return date is required for a return journey.')
    }

    const clientReferenceId = newClientReferenceId('SRC')
    const journeys = [
      {
        origin: input.origin,
        destination: input.destination,
        cabin_class: input.cabinClass,
        departure_date: input.departureDate,
      },
    ]
    if (input.journeyType === 'return' && input.returnDate) {
      journeys.push({
        origin: input.destination,
        destination: input.origin,
        cabin_class: input.cabinClass,
        departure_date: input.returnDate,
      })
    }

    const search = await FlightSearch.create({
      userId,
      clientReferenceId,
      journeyType: input.journeyType,
      origin: input.origin,
      destination: input.destination,
      departureDate: input.departureDate,
      returnDate: input.returnDate ?? null,
      adults: input.adults,
      children: input.children,
      infants: input.infants,
      cabinClass: input.cabinClass,
      status: 'pending',
    })

    try {
      const response = await client.search(
        {
          client_referenceId: clientReferenceId,
          journey_type: input.journeyType,
          adults: input.adults,
          children: input.children,
          infants: input.infants,
          journeys,
        },
        userId
      )
      const mapped = mapSearchResults(response.body)
      search.traceId = mapped.traceId
      search.resultsJson = mapped.results
      search.vendorPayload = response.body
      search.status = mapped.status === 'SUCCESS' ? 'completed' : 'failed'
      search.errorMessage = mapped.status === 'SUCCESS' ? null : mapped.message || 'Search failed.'
      await search.save()
    } catch (error) {
      search.status = error instanceof AeronflyConfigError ? 'supplier_unconfigured' : 'failed'
      search.errorMessage = error instanceof Error ? error.message : 'Search failed.'
      await search.save()
    }

    return search
  }

  async quote(userId: number, search: FlightSearch, token: string) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }

    const selected = (search.resultsJson ?? []).find((row) => row.token === token)
    if (!selected) {
      throw new Error('That fare is not part of this search.')
    }

    const clientReferenceId = newClientReferenceId('QTE')
    const quote = await FlightQuote.create({
      flightSearchId: search.id,
      userId,
      clientReferenceId,
      traceId: search.traceId,
      token,
      priceChanged: false,
      status: 'pending',
    })

    try {
      const rule = await client.fareRule(
        {
          trace_id: search.traceId,
          token,
          client_referenceId: newClientReferenceId('RUL'),
        },
        userId
      )
      const quoted = await client.fareQuote(
        {
          trace_id: search.traceId,
          token,
          client_referenceId: clientReferenceId,
        },
        userId
      )
      const mapped = mapFareQuote(quoted.body)
      quote.fareRulesJson = {
        text: fareRuleText(rule.body),
        payload: rule.body,
      }
      quote.vendorPayload = quoted.body
      quote.priceChanged = mapped.priceChanged
      quote.isLcc = mapped.isLcc
      quote.passportRequiredAtBook = mapped.passportRequiredAtBook
      quote.passportRequiredAtTicket = mapped.passportRequiredAtTicket
      quote.quotedPaise = mapped.quotedPaise
      quote.currency = mapped.currency
      quote.traceId = mapped.traceId ?? search.traceId
      quote.status =
        mapped.status === 'SUCCESS' && mapped.quotedPaise !== null ? 'quoted' : 'failed'
      quote.errorMessage = quote.status === 'quoted' ? null : mapped.message || 'Fare quote failed.'
      await quote.save()
    } catch (error) {
      quote.status = 'failed'
      quote.errorMessage = error instanceof Error ? error.message : 'Fare quote failed.'
      await quote.save()
    }

    return quote
  }
}
