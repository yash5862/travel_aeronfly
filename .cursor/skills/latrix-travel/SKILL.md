---
name: latrix-travel
description: Latrix Travel project overview. Same roles, permissions, dashboard UI, and wallet debit rules as bill-app. Use when adding auth, RBAC, flights, or money behavior.
---

# Latrix Travel

AdonisJS 7 + Inertia React flight booking app. Separate from bill-app. Same session auth, role slugs, permission style, dashboard tokens, and paise wallet rules.

## Read first

- Product locks: `docs/product-locks.md`
- Auth and roles: `docs/auth/business-logic/session-and-roles.md`
- Wallet: `docs/wallet/debit-rules.md`
- Safe change: `guides/safe-change-checklist.md`
- Framework: `.flow/docs/`

## Conventions

- Login accepts email or 10-digit mobile, same as bill-app.
- Role slugs: `super_admin`, `cto`, `admin`, `operation_supervisor`, `finance_manager`, `kyc_manager`, `super_distributor`, `master_distributor`, `distributor`, `retailer`.
- Permission keys use bill-app naming. Shared keys stay identical. Flight use key is `service.flight`.
- Dashboard pages require `middleware.auth()`. Permission pages also use `middleware.authorize()`.
- Tests use SQLite at `tmp/test.sqlite3`. Never point tests at the development database.
