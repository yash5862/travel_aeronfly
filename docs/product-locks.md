# Product locks

These decisions are locked for Latrix Travel. Later milestones implement them. They are not demo shortcuts.

## System

- Latrix Travel is a real production system for flight booking.
- It lives in its own repository. Bill-app stays the bill-pay, wallet, and payout portal.
- Flights ship first. Hotel, bus, transfer, and insurance may be built against published UAT bases after flight checkout exists. Their production enablement waits until flights are live and those production hosts are confirmed in writing.
- The UI uses the same tokens, dashboard shell, forms, and tables as bill-app.
- Do not copy BBPS, CC Bill, payout, QR, POS, or Payment Bridge into this app.

## Roles and permissions

Roles and permissions match bill-app.

- Role types: `member`, `employee`, `staff`
- System roles: `super_admin`, `cto`
- Member and staff roles follow the bill-app hierarchy: retailer, distributor, admin, and the other bill-app staff roles
- Permission keys use the same naming style as bill-app (`resource.action`)
- Retailer Use keys are granted on purpose. Deploy sync must not re-grant them and undo portal toggles
- Travel adds its own keys, for example `service.flight` and flight report keys, without renaming the bill-app keys

Session auth, Bouncer, and the permission catalogue are M2.

## Wallet

Wallet debit is developed the same way as bill-app.

- Amounts are stored and transmitted in paise
- A flight checkout debits the retailer wallet before the ticket call
- A hard vendor failure refunds the debit
- A timeout stays awaiting. It is not marked failed and it is not refunded until reconcile proves the ticket did not issue
- A cancel request is not a refund. Refund posts only after the vendor confirms the refund amount
- The same checkout must not retry book or ticket with a new client reference
- Ledger rows carry a channel. Travel debit and refund use channel `travel`

The ledger, debit, and refund paths are M5. The rules are locked now so later code cannot invent a different money flow.

## Vendor

- AeronFly is the flight supplier. It is separate from the AeronPay CC Bill 2 API already used by bill-app.
- Do not reuse the bill-app AeronPay client, CC Bill provider rows, or the existing travel callback that only logs events.
- UAT base URLs and the published flight sequence are recorded in `docs/flights/aeronfly-contract.md`.
- Production URL, credentials, IP allowlist, webhook existence, idempotency, and refund timing stay open until AeronFly confirms them in writing.
- The public introduction page now lists Production Base URL `https://api.aeronfly.travel` and flight search `/api/serviceapi-prod/api/flight/search`. That listing does not unlock production calls, credentials, allowlist, webhooks, idempotency, or refund SLA. Those still need written confirmation.
