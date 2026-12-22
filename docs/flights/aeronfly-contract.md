# AeronFly flight contract notes

Source: public docs at `https://developers.aeronfly.com/reference/developer-introduction`, read for M0. Examples in those docs are not a live contract.

AeronFly is not the AeronPay CC Bill 2 API. Bill-app CC Bill 2 uses `aeronpay.in`. Do not point this app at those hosts or reuse those credentials.

## Auth

Requests send `client-Id` and `client-secret` headers. Header names are case-insensitive on HTTP, but the client should send the documented spelling.

## UAT bases

- Flight: `https://uat.aeronfly.com/api/serviceapi-uat/api/flight`
- Hotel: `https://uat.aeronfly.com/api/serviceapi-uat/api/hotel`
- Bus: `https://uat.aeronfly.com/api/serviceapi-uat/api/bus`
- Transfer: `https://uat.aeronfly.com/api/serviceapi-uat/api/transfer`
- Insurance: `https://uat.aeronfly.com/api/serviceapi-uat/api/insurance`

## Search request

`POST /search` with `client_referenceId`, `journey_type`, `adults`, `children`, `infants`, and `journeys[]` (`origin`, `destination`, `cabin_class`, `departure_date`).

The response carries `trace_id` and `result[]`. Each result has `segments` and `fare_options[]`. Each fare option has a `token` and `fare.total_amount` in rupees.

## Fare rule and fare quote

Both `POST /fare_rule` and `POST /fare_quote` send `trace_id`, `token`, and `client_referenceId`. Fare quote returns `price_changed` and a quoted `fare.total_amount` in rupees.

## Flight sequence

1. `POST /search`
2. Fare rule
3. Fare quote with `trace_id`, `token`, and `client_referenceId`
4. Special service request. The published path is `/special_serivce_request`. Keep that spelling until the vendor corrects it.
5. Book for GDS
6. Ticket. LCC ticket includes passengers. Non-LCC ticket uses `pnr` and `booking_id`.
7. `POST /fetch_bookings` with `booking_id` and `client_referenceId`. Success includes `pnr` and `booking_id`.

Also published:

- `POST /cancellation_charges` with `client_referenceId`, `booking_id`, `request_type`. Success includes `cancellation_charges` and `refund_amount`.
- `POST /cancel` with `client_referenceId`, `booking_id`, `request_type`, `reason`, `remarks`. Success includes `request_id` and `request_status`. One example returns `Unassigned`.
- `POST /cancellation_status` with `request_id` and `client_referenceId`. Success includes `request_status`. Refund amount is not in the published cancellation-status example.
- `POST /release_pnr` with `booking_id`, `source`, `client_referenceId`.
- Calendar fares, price RBD, and reissue.

## Amounts

Doc examples use rupees, for example `6237`. Latrix Travel stores paise. Convert on the boundary and keep the vendor payload for audit.

## Cancel

A success message on cancel does not prove the refund settled. One example returns `request_status` of `Unassigned`. Refund the wallet only after the refund amount is confirmed.

## Production listing

The public introduction page now lists Production Base URL `https://api.aeronfly.travel` and flight search path `/api/serviceapi-prod/api/flight/search`. The flight production base derived from that page is `https://api.aeronfly.travel/api/serviceapi-prod/api/flight`. That listing is not go-live approval. The host stays blocked until `AERONFLY_ALLOW_PRODUCTION=true`. Auth headers stay `client-Id` and `client-secret`.

Hotel, bus, transfer, and insurance production paths remain unconfirmed. Do not invent those URLs.

## Not published

- Written confirmation of production credentials, IP allowlist, webhook existence, idempotency, and refund timing
- Hotel, bus, transfer, and insurance production paths
- Webhook or callback for ticket or cancel status
- Idempotency rules for book and ticket
- Refund SLA
- Production IP allowlist
