# Booking search UI commands

Product-owner commands for flight, hotel, and bus search. Implement these in order. Do not invent AeronFly city ids, country payloads, production hosts, or vendor answers.

## References

- MakeMyTrip / Google Flights: trip-type tabs, From/To typeahead with city and airport code, swap, dates, travellers and cabin in one summary control, one Search action.
- Booking.com / hotel search: destination typeahead for city or hotel, check-in and check-out, guests summary.
- redBus / MakeMyTrip bus: From city, To city, date, Search. Suggestions must resolve to a real city id.
- Google Travel UX: allow typing, suggest after a short query, keep the first search small.

## Hard locks

- Flight search still submits 3-letter IATA `origin` and `destination`.
- Hotel search still submits vendor `locationType` and `locationId` from the published locations lookup.
- Bus City List stays unpublished. Do not invent a city-name to city-id map. Bus suggestions may use only a typed vendor city id, or city ids already stored on that user's own bus searches.
- Tests never call a live AeronFly host.
- Wallet, debit, and permission rules stay unchanged.
- Dashboard shell and content card stay. Search pages keep bill-app tokens.

## Commands

1. Replace the cramped 3-column search grids on `/flights`, `/hotels`, and `/buses` with a booking search widget: product tabs, large fields, swap, and one primary Search button.
2. Flight From/To: typeahead over a local IATA airport catalog. Match city, airport name, or code. Show popular airports when the field is focused and empty. Submit the selected IATA code.
3. Flight travellers: one control that summarises adults, children, infants, and cabin, with steppers inside.
4. Hotel destination: typeahead against `GET /hotels/locations.json?q=` after 2 characters. Selecting a row fills location type, location id, and query. Do not ask the retailer to paste a location id.
5. Bus From/To: booking-style city fields. Suggest the typed numeric vendor id and that user's recent vendor city ids. Keep the unpublished city-list note ops-visible.
6. JSON suggestion routes require auth and the product Use key. Hotel location JSON uses the existing locations mapper and fake transport in tests. Never return credentials or raw vendor secrets.
7. Keep existing POST search field names so checkout and tests stay valid.
8. Log the UI rule in the flight and travel business-logic docs.

## Do not

- Invent bus city ids or a fake city list
- Call production hosts
- Change debit-before-ticket or cancel-is-not-refund
- Copy BBPS or payment widgets into travel
