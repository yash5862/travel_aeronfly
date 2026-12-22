# Reports and staging

## Reports

- `/reports/flights` requires `report.flight.view`.
- A retailer sees only their own bookings. Staff with `report.flight.view` see every booking.
- Filters: status, date from, date to, and checkout reference.
- Amounts display in rupees. Stored amounts stay paise.
- CSV export requires `report.flight.export`. Retailers do not get export on a fresh install.

## Staging

- Staging uses PostgreSQL. Local development and tests stay on SQLite.
- Staging runs pending migrations. It does not run `db:seed`, `db:reset`, or demo seeds.
- `node ace deploy:sync` runs pending migrations and additive permission grants. It does not re-grant retailer Use keys `service.flight`, `service.hotel`, `service.bus`, `service.transfer`, or `service.insurance`. `--dry-run` previews grants without writing.
- Staging steps live in `docs/operations/staging.md`.
- Staging talks to AeronFly UAT only after credentials are set. Production hosts stay blocked.
- Do not copy BBPS, CC Bill, payout, QR, POS, or Payment Bridge into this app.
