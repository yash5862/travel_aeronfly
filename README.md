# Latrix Travel

Production flight booking for Latrix. Separate from LatrixWorld bill-app. Same dashboard look, same roles and permissions, same wallet debit rules in paise.

## Requirements

- Node.js 24 or newer
- npm

## Local start

```bash
cp .env.example .env
node ace generate:key
npm install
npm run dev
```

The app listens on `http://localhost:3340`.

```bash
node ace migration:run
node ace db:seed
```

On an existing local database, add only the CTO login with `node ace seed:cto`. Do not run `db:seed` just to add that user. Staging and production stay unseeded.

Local seed logins:

| Account | Login | Password |
| --- | --- | --- |
| Super admin | `superadmin@latrixworld.in` | `SuperAdmin@123` |
| CTO | `jhdpco11039@gmail.com` or `7698896646` | `Password@123` |
| Admin | `support.latrixworld@gmail.com` | `Password@123` |
| Retailer | `retailer@latrixworld.in` or `9876543210` | `Password@123` |

Local seed credits the retailer wallet with ₹50,000.00.

- Sign-in: `/login`
- Dashboard: `/dashboard`
- Bookings: `/bookings`
- Search: `/flights`
- Wallet: `/wallet`
- Flight reports: `/reports/flights`
- Health: `/health`

Local development uses SQLite at `tmp/db.sqlite3`. Tests use `tmp/test.sqlite3`. Staging and production use PostgreSQL (`DB_CONNECTION=pg`).

## Scripts

```bash
npm run dev
npm test
npm run typecheck
npm run css:audit
npm run build
```

## Docs

Product locks, vendor questions, and wallet rules live in `docs/`.

## Launch readiness

Checkout debits the wallet before ticket. Search, quote, book, ticket, reconcile, and cancel call AeronFly UAT only after credentials are set. Production hosts stay blocked. A cancel request is not a refund.

M8 adds `/reports/flights` and CSV export. Staging uses PostgreSQL and `node ace deploy:sync`. See `docs/operations/staging.md`.

M9 is readiness in this tree. `node ace launch:check` reports host, credentials present or missing, production blocked, and vendor questions. It exits 1 while go-live stays closed. Settings shows the same report and never prints secrets. `/health` stays public and does not leak secrets.

Go-live stays closed because AeronFly has not answered the vendor questions in writing. Do not invent a production URL, credentials, webhooks, idempotency, or refund SLA.

M10 adds UAT hotel, bus, transfer, and insurance search and checkout. Production hosts for those products stay blocked. Bus city ids and transfer country codes are typed because those lookups are unpublished. Wallet debit happens before book or confirm. Cancel is not a refund.
