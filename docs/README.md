# Latrix Travel docs

Latrix Travel is a production booking system for AeronFly flights. It is a separate app from LatrixWorld bill-app. The dashboard look, roles, permissions, and wallet debit follow bill-app.

## Start here

- [Product locks](./product-locks.md) — decisions that stay fixed while the app is built
- [Vendor open questions](./flights/vendor-open-questions.md) — AeronFly items that still need a written answer
- [Flight API notes](./flights/aeronfly-contract.md) — what the public docs currently show
- [Wallet debit rules](./wallet/debit-rules.md) — money rules to implement with the same paise ledger as bill-app
- [Session auth and roles](./auth/business-logic/session-and-roles.md) — login, bill-app roles, and permission gates
- [Invite set-password and forgot-password](./auth/business-logic/invite-and-password-reset.md) — no public register; invite tokens and reset codes
- [Profile, password, 2FA, TPIN, and sessions](./auth/business-logic/profile-and-2fa.md) — signed-in account pages
- [Profile and sessions](./auth/business-logic/profile-and-sessions.md) — profile surfaces and TPIN gate
- [Hierarchy and member create](./members/business-logic/hierarchy-and-create.md) — parent, visible tiers, invite signup
- [Account status](./members/business-logic/account-status.md) — lock, unlock, deactivate, reactivate
- [Account wallet manager](./wallet/business-logic/account-manager.md) — load, transfer, revert, lock, unlock
- [Roles and permissions](./admin/business-logic/roles-and-permissions.md) — role edit, catalog, member overrides
- [System settings](./admin/business-logic/system-settings.md) — launch readiness cards, no payment toggles
- [Activity and status audit](./audit/business-logic/activity-and-status.md) — activity logs, status history, flight API logs
- [Search and fare quote](./flights/business-logic/search-and-quote.md) — UAT host lock, paise quotes, and audit
- [Debit and ticket](./wallet/business-logic/debit-and-ticket.md) — wallet debit before ticket, refund, and awaiting
- [Booking details and reconcile](./flights/business-logic/booking-details-and-reconcile.md) — fetch bookings with the same checkout reference
- [Cancel and refund](./flights/business-logic/cancel-and-refund.md) — cancel is not a refund
- [Reports and staging](./flights/business-logic/reports-and-staging.md) — flight report, export, and staging sync
- [Staging](./operations/staging.md) — PostgreSQL, migrate, deploy sync, UAT host
- [AeronFly relay](./operations/aeronfly-relay.md) — local outbound calls through staging
- [AeronFly relay commands](./product-owner/aeronfly-relay.md) — product-owner commands for the relay
- [Production soft launch](./operations/production-soft-launch.md) — readiness in this tree; go-live stays closed until vendor answers
- [Launch readiness](./operations/business-logic/launch-readiness.md) — `launch:check` fails closed; settings show Not ready
- [Hotel, bus, transfer, insurance](./travel/business-logic/hotel-bus-transfer-insurance.md) — UAT modules with the same wallet rules
- [Booking search UI](./product-owner/booking-search-ui.md) — flight, hotel, and bus search widget commands

## Milestones

| Milestone | Scope | Status |
| --- | --- | --- |
| M0 | Product locks and vendor questions | Written |
| M1 | Repo skeleton, bill-app shell, health, tests | In this tree |
| M2 | Session auth, bill-app roles and permissions | In this tree |
| M3 | AeronFly client and audit log | In this tree |
| M4 | Search and fare quote | In this tree |
| M5 | Passengers, wallet debit, book and ticket | In this tree |
| M6 | Booking details and reconcile | In this tree |
| M7 | Cancel and refund | In this tree |
| M8 | Reports and staging | In this tree |
| M9 | Production soft launch | Readiness in this tree; go-live closed |
| M10 | Hotel, bus, transfer, insurance | UAT modules in this tree; production unpublished |
