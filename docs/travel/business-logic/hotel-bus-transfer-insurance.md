# Hotel, bus, transfer, and insurance

Flights stay the first live product. These modules use the published UAT bases only. Production hosts for these products are unpublished and stay blocked. Each product needs its Use key and its global On switch.

## Shared money rules

- Amounts are integer paise.
- Debit the wallet before book or confirm. Channel is `travel`.
- Insufficient balance does not call the vendor.
- Hard vendor failure refunds the debit.
- Timeout or unknown stays `awaiting`. The debit stays until reconcile proves the outcome.
- Reconcile refunds only when the vendor returns `FAILED`. Any other unproven payload leaves the booking `awaiting`.
- `SUCCESS` missing `booking_id`, a confirm flag, or other required proof stays `awaiting`. Do not refund.
- If transfer or insurance book already stored a vendor booking id, a later incomplete or `FAILED` confirm stays `awaiting`. Do not refund while a vendor booking may exist.
- A hard-fail refund credits the wallet first. Mark `failed` only after the refund ledger row exists, or when there was no debit. If the credit throws, the booking stays `awaiting`.
- Cancel is accepted only with a request or cancel id and a status that is not `FAILED`. A failed or incomplete cancel payload leaves the booking `confirmed`. Timeout leaves `confirmed`.
- Cancel is not a refund. Credit only a vendor-confirmed refund amount whose status is not Unassigned, Pending, or Acknowledged.
- One checkout reference is stored and reused. Do not retry with a new reference.
- Missing credentials keep search closed. Tests never call a live AeronFly host.
- Each product needs its Use key and its global On switch. Off blocks search and checkout for everyone.

## Permissions

- Use keys: `service.hotel`, `service.bus`, `service.transfer`, `service.insurance`
- Report keys: `report.hotel.view`, `report.bus.view`, `report.transfer.view`, `report.insurance.view`
- Only the booking owner with the product Use key may POST cancel.
- Staff with the report key may view, reconcile, and poll cancel status. They must not cancel another user's booking.
- Retailer Use keys are granted on fresh install only. Deploy sync must not re-grant them.

## UAT bases

- Hotel: `https://uat.aeronfly.com/api/serviceapi-uat/api/hotel`
- Bus: `https://uat.aeronfly.com/api/serviceapi-uat/api/bus`
- Transfer: `https://uat.aeronfly.com/api/serviceapi-uat/api/transfer`
- Insurance: `https://uat.aeronfly.com/api/serviceapi-uat/api/insurance`

## Published sequences

- Hotel: locations, search, search details, room details, pre-book, book, booking details, cancel
- Bus: search, seat layout, boarding point, block, book, booking details, cancel, cancellation details. City List is unpublished.
- Transfer: country list, city list, locations, search, book, confirm booking, booking details, cancel, cancellation status. Country List response is unpublished.
- Insurance: search, book, confirm booking, booking details, cancel. Response schemas are unpublished beyond examples.

## Incomplete vendor contracts

If a required lookup is unpublished or unusable, that step stays closed and ops-visible. The app does not invent city lists, country payloads, or production URLs.

## Implementation in this tree

- Host lock allows only the documented UAT hostname and path unless production is explicitly allowed with an explicit URL.
- Search pages stay closed when credentials are missing.
- Hotel search is a booking widget. Destination typeahead uses `GET /hotels/locations.json?q=` and the published locations mapper. Search still submits vendor `locationType` and `locationId`.
- If AeronFly rejects the locations call, the dropdown shows the vendor message. A local IP that is not whitelisted stays ops-visible. The app does not invent hotel location ids.
- Bus search accepts typed `origin_id` and `destination_id`. City suggestions may use only a typed vendor city id, or city ids already stored on that user's own bus searches. The unpublished City List stays ops-visible.
- Transfer search accepts a typed `country_code`.
- Hotel search details poll `GET /search_hotel/{trace_id}` only with the stored trace id.
- Insurance mapping uses example fields `token`, `trace_id`, `fare.total_amount`, and `booking_id`.
- Wallet keys are `{product}-debit:{checkoutReference}`, `{product}-refund:{checkoutReference}`, and `{product}-cancel-refund:{checkoutReference}`.
- Cancel statuses Unassigned, Acknowledged, and Pending do not credit the wallet.
