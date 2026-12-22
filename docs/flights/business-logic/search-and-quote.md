# Search and fare quote

## Host and credentials

- Default flight host is UAT: `https://uat.aeronfly.com/api/serviceapi-uat/api/flight`.
- Production hosts stay blocked until `AERONFLY_ALLOW_PRODUCTION=true`. The public introduction page lists `https://api.aeronfly.travel`; that listing is not go-live approval.
- Credentials resolve from encrypted settings, then env. The app does not invent credentials.
- Missing credentials stop the vendor call. The search page stays usable and shows that the supplier is not configured.
- Search requires `service.flight` and flight service On.
- Tests never call a live AeronFly host.
- Local outbound calls can go through the staging relay. See `docs/operations/aeronfly-relay.md`.
- A failed flight call stores a short public vendor description when AeronFly returns one.

## Search

- Search requires `service.flight`.
- The search page is a booking widget: trip type, From/To typeahead, swap, dates, and one travellers control. From/To suggestions come from the local IATA catalog at `GET /flights/airports.json`. Search still submits 3-letter `origin` and `destination`.
- Each search gets its own `client_referenceId`. The vendor `trace_id` and fare `token` are stored from the response. The app does not invent those values.
- Vendor fare amounts are rupees. Latrix stores paise and keeps the vendor payload for audit.
- An empty result is a successful search with no inventory. The app does not fabricate flights.

## Fare quote

- Fare rule and fare quote send the stored `trace_id`, the selected fare `token`, and a new `client_referenceId`.
- The quote row stores the quoted total in paise. A quote does not debit the wallet. Debit happens at checkout.
- If the vendor sets `price_changed`, the quote page shows that the fare changed. The stored quote is the vendor quote, not the search fare.

## Audit

- Every AeronFly call writes an `aeronfly_api_logs` row with endpoint, HTTP status, duration, actor, and redacted request/response.
- `client-secret` is never stored.
- Staff with `audit:flightApiLog.view` can open the flight API log.

## Do not

- Call cancel or refund-from-cancel in search and quote. Cancel stays M7.
- Retry book or ticket with a new checkout reference.
- Point this client at AeronPay CC Bill hosts or credentials.
- Pass the full supplier base URL, raw client id, or secret to Inertia search pages.
