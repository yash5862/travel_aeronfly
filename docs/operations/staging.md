# Staging

Staging is the first shared environment for Latrix Travel. It is not production.

## Database

- Staging uses PostgreSQL (`DB_CONNECTION=pg`).
- Local development and tests stay on SQLite.
- Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_DATABASE` from the environment.

## Deploy

```bash
node ace migration:run --force
node ace deploy:sync
```

Preview grants without writing:

```bash
node ace deploy:sync --dry-run
```

`deploy:sync` runs pending migrations and additive permission grants. It does not run `db:seed`, `db:reset`, or demo seeds. It does not re-grant retailer Use keys `service.flight`, `service.hotel`, `service.bus`, `service.transfer`, or `service.insurance`.

## Process

- The HTTP port comes from `PORT` in the environment.
- `HOST` and `APP_URL` also come from the environment.
- Staging talks to AeronFly UAT only after credentials are resolved from encrypted admin settings or the `AERONFLY_CLIENT_ID` / `AERONFLY_CLIENT_SECRET` env fallback.
- Staging can host the AeronFly relay. Enable the relay and leave the relay host empty. See [AeronFly relay](./aeronfly-relay.md).
- Staging hostname is `travel.latrixworld.in`. The earlier origin `https://travel-test.217.216.78.36.sslip.io` remains available as a fallback while that hostname is bound.
- AeronFly must whitelist staging IPv4 `217.216.78.36`.
- First empty boot uses `node ace staging:bootstrap`. Do not run `db:seed`.
- Existing databases apply pending migrations with `node ace deploy:sync`. That command has no `--force` flag.
- Default host is `https://uat.aeronfly.com/api/serviceapi-uat/api/flight`.

## Production stays blocked

- Production hosts `api.aeronfly.travel` and `api.aeronfly.com` stay blocked unless `AERONFLY_ALLOW_PRODUCTION=true` and a written production base URL are both set.
- Do not point staging at a guessed production host.
- Do not copy BBPS, CC Bill, payout, QR, POS, or Payment Bridge into this app.

## Do not

- Run `node ace db:seed` on staging
- Run `node ace db:reset` on staging
- Re-grant `service.flight`, `service.hotel`, `service.bus`, `service.transfer`, or `service.insurance` from deploy sync
