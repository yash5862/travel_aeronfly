# Launch readiness

M9 records whether production soft launch can open. It does not deploy, and it does not open go-live.

## Fail closed

`node ace launch:check` prints a report and exits 1 when any of these is true:

- The active resolved AeronFly client id or client secret is missing
- The flight host is blocked, or it is not UAT unless `AERONFLY_ALLOW_PRODUCTION=true` and an explicit production base URL are both set
- Vendor open questions are unanswered

Credentials come from encrypted settings, then env, for the active environment. Saving production credentials does not make launch ready. Production stays blocked while the lock is on.

Vendor questions stay open unless `docs/flights/vendor-answers.md` exists with written answers. The app does not create that file and does not invent answers.

## Settings and health

- `/admin/system-settings/launch-readiness` shows launch readiness: hostname, credentials present or missing, production blocked, and vendor questions open. It never prints secrets. `/admin/settings` redirects to system settings.
- `/health` stays public. It returns `status` and `service` only.

## Guards that stay on

- Default host is UAT: `https://uat.aeronfly.com/api/serviceapi-uat/api/flight`
- `api.aeronfly.travel` and `api.aeronfly.com` stay blocked unless production is explicitly allowed with a written production URL
- Tests never call a live AeronFly host
- This work does not set `AERONFLY_ALLOW_PRODUCTION=true`

## Go-live

Go-live stays closed because AeronFly has not answered the vendor questions in writing.
