# Debit and ticket

## Wallet

- Balances and ledger amounts are integer paise.
- Every ledger row has a channel. Travel debit and refund use `travel`. Admin load uses `admin`.
- Debit locks the wallet row, rejects insufficient spendable balance, and uses idempotency key `travel-debit:{checkoutReference}`.
- A second debit for the same checkout reference returns the existing row. A changed amount is rejected.
- Refund uses idempotency key `travel-refund:{checkoutReference}` and credits only the original debit amount.

## Checkout

- Checkout requires `service.flight`, flight service On, and a quoted fare owned by the signed-in user.
- Passenger counts must match the search: adults, children, infants.
- Passport number and expiry are required only when the fare quote set `passport_required_at_book` or `passport_required_at_ticket`.
- One quote can create only one booking. The checkout `client_referenceId` is stored and reused. Book and ticket are not retried with a new reference.
- The wallet is debited for the quoted paise before book or ticket. If the wallet cannot cover the quote, the vendor call does not run.

## Vendor sequence

- LCC: `POST /ticket` with passengers.
- Non-LCC: `POST /book` with passengers, then `POST /ticket` with `pnr` and `booking_id`.
- Special service request stays optional. The published path remains `/special_serivce_request`.
- Ticket issued requires vendor `SUCCESS` and a PNR. Book success alone is not a ticket.
- `SUCCESS` without a PNR, a missing `booking_id`, an empty or unknown status, or any other incomplete payload is unknown. It is not a hard fail.

## Outcomes

| Vendor result | Booking state | Wallet |
| --- | --- | --- |
| Ticket issued | ticketed | Debit stays |
| Hard failure, ticket not issued | failed | Refund the debit |
| Timeout or unknown | awaiting | Debit stays until reconcile |
| SUCCESS without PNR or missing booking id | awaiting | Debit stays until reconcile |
| Price changed after debit | failed | Refund the debit |

## Heal

- A hard-fail refund credits the wallet first. The booking is marked `failed` only after the refund ledger row exists, or when there was no debit.
- If the refund credit throws, the booking stays `awaiting` and the error stays visible.
- Service Off blocks new checkout. It does not skip debit-heal, awaiting, reconcile, cancel-status poll, or refund rules.

## Ops visibility

Awaiting bookings stay on the bookings list. Staff with `report.flight.view` can see every booking. A debit without a proven ticket is never marked settled.

## Do not

- Retry book or ticket with a new checkout reference.
- Refund on timeout.
- Treat cancel as a refund. Cancel and refund follow `docs/flights/business-logic/cancel-and-refund.md`.
- Call a guessed production host.
