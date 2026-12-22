# Wallet debit rules

These rules match bill-app money handling. M5 implements them. Do not ship a flight ticket path that skips them.

## Admin load

- Admin load lives at `POST /account/load` and credits the actor’s own wallet.
- `/admin/wallet-load` redirects to `/account`.
- See [Account wallet manager](./business-logic/account-manager.md).

## Storage

- Store wallet balance, quote, debit, and refund in integer paise.
- Display rupees only in the UI.
- Never use floating-point rupee math for ledger totals.

## Debit before ticket

1. Fare quote is saved in paise against a checkout reference.
2. The retailer wallet is debited for that quote before the ticket call. If a minimum account balance is stored, spendable must stay at or above that floor after the debit.
3. The ledger row records channel `travel`, the checkout reference, and the actor.
4. If the wallet cannot cover the quote, the ticket call does not run.

## Outcomes

| Vendor result | Booking state | Wallet |
| --- | --- | --- |
| Ticket issued | ticketed | Debit stays |
| Hard failure, ticket not issued | failed | Refund the debit |
| Timeout or unknown | awaiting | Debit stays until reconcile |
| Cancel requested | cancel pending | No refund yet |
| Refund amount confirmed | cancelled | Credit the confirmed refund in paise |

## Retries

- Reconcile an awaiting booking with the same `client_referenceId`.
- Do not create a new checkout reference to retry book or ticket for the same passenger set and fare.
- A second debit for the same checkout reference returns the existing row. A changed amount is rejected.

## Ops visibility

If a debit succeeds and the ticket result cannot be proven, the booking stays awaiting and visible to staff. The wallet must not be marked settled while the ticket is unknown.
