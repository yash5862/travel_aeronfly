# Production soft launch

Production soft launch stays closed until AeronFly answers the vendor questions in writing.

## Required before go-live

- Written confirmation of the production flight base URL. The public introduction page now lists `https://api.aeronfly.travel` and flight search `/api/serviceapi-prod/api/flight/search`. That listing is not go-live approval.
- Issued production `client-Id` and `client-secret`. Production credentials are not invented.
- IP allowlist, if AeronFly requires one
- Written webhook, idempotency, and refund SLA answers, or an explicit statement that they do not exist

## Guards that stay on

- Default host is UAT: `https://uat.aeronfly.com/api/serviceapi-uat/api/flight`
- Production hosts `api.aeronfly.travel` and `api.aeronfly.com` stay blocked unless `AERONFLY_ALLOW_PRODUCTION=true` and an explicit production base URL are both set
- The production lock stays on in this work. Saving production credentials does not flip the lock.
- The app does not invent credentials
- Tests never call a live AeronFly host
- CSRF stays on outside tests

## Soft launch command

`node ace launch:check` reports whether the process is ready. It fails closed when credentials are missing, the host is blocked, or vendor answers are still open.

Vendor questions stay open unless `docs/flights/vendor-answers.md` exists with written answers. Do not invent that file.

`/admin/settings` shows the same readiness report and never prints secrets. `/health` stays public and does not leak secrets.

M9 in this tree is readiness only. Go-live stays closed.

## Do not

- Point the app at a guessed production host
- Reuse bill-app AeronPay credentials or the bill-app travel callback
- Run `db:seed` or `db:reset` on staging or production
- Treat the newly listed production URL as go-live approval

Existing databases apply additive schema with `node ace deploy:sync`. That command has no `--force` flag. This feature needs no new permission keys. Do not add retailer Use keys to `permission_role_grants.ts`.
