# AeronFly relay

Product-owner commands for an AeronFly staging relay. Local travel calls AeronFly through the staging host so the vendor sees one stable IP. Implement these in order. Do not copy BBPS, AeronPay, payout, QR, POS, or Payment Bridge. Do not call a live AeronFly host from tests. Do not print secrets.

Bill-app is the source of truth for the relay pattern only: staging host mode, local client mode, shared secret header, empty outbound host on staging, CSRF exception, and write-only secret.

## Hard locks

- Copy the bill-app relay pattern. Do not copy AeronPay, BBPS, or payout product code, routes, or settings cards.
- Tests never call a live AeronFly host. Fake transport only.
- Secrets never render in UI, logs, activity meta, or Inertia props. That includes the relay secret, `client-secret`, stored ciphertext, and env secret values.
- Staging relay host stays empty so staging does not loop back to itself.
- Local client mode is on only when relay is enabled and both relay host and relay secret are set.
- Staging looks up its own AeronFly credentials and calls the vendor. Local does not send vendor credentials to the relay.
- Relay forwards only documented AeronFly HTTPS URLs. Production URLs stay blocked unless `AERONFLY_ALLOW_PRODUCTION=true`.
- Direct and relay-forward vendor calls use IPv4 so AeronFly sees the staging IPv4.
- CSRF stays on. Except only `POST /api/dev/aeronfly-relay/forward`.
- Reuse `admin:systemSettings.view` and `admin:systemSettings.update`.
- Do not run `db:seed` or `db:reset` on staging. First empty staging boot uses `staging:bootstrap`, which refuses when any user already exists.
- Do not set `AERONFLY_ALLOW_PRODUCTION=true`.
- Do not invent AeronFly production hosts, credentials, or vendor answers.
- AeronFly must whitelist the staging IPv4. The relay cannot succeed until that whitelist includes the staging egress IP.

## Modes

| Host | Relay enabled | Relay host | Behavior |
| --- | --- | --- | --- |
| Local | On | Staging base URL | Outbound vendor calls POST to `{relay-host}/api/dev/aeronfly-relay/forward` with `X-Aeronfly-Relay-Secret` |
| Staging | On | Empty | Accepts relay forwards and calls AeronFly from the staging IP |
| Any | Off | Unused | Calls AeronFly directly |

## Commands

1. Add encrypted relay settings: enabled, host, secret. Blank secret keeps the stored secret. Settings UI lives on `/admin/system-settings/aeronfly`.
2. Add `POST /api/dev/aeronfly-relay/forward`. No session. Secret header required. Disabled relay returns 503. Bad secret returns 401. Staging with a relay host set refuses the forward so it cannot loop.
3. Allow only HTTPS URLs whose host and path match the documented UAT flight, hotel, bus, transfer, or insurance bases. Reject every other URL.
4. Staging injects its own `client-Id` and `client-secret`. Ignore any vendor credential headers from the caller.
5. Local default transport uses the relay when client mode is on. Tests keep replacing transport, so existing fakes stay in place.
6. Write redacted `aeronfly_api_logs` rows for relay forwards. Never store the relay secret or vendor credentials.
7. Surface a short public vendor description on flight calls, same as hotel and bus already do. Drop messages that mention secrets.
8. Add `staging:bootstrap` for an empty staging database: sync roles, create one admin from env, refuse if any user exists. Do not create demo retailers or wallet opening credits.
9. Document local vs staging relay settings in `docs/operations/aeronfly-relay.md` and update staging, system settings, and search docs.
10. Tests cover host allowlist, secret rejection, disabled relay, loop refusal, settings save without secret leak, and local client URL building. Guest and retailer still cannot open AeronFly settings.

## Deploy

- Staging is a new site. Do not reuse bill-app, FerryEase, or Oditrail ports or databases.
- Keep source off the server. Upload a production build, keep `shared/.env`, run migrations and `deploy:sync`.
- After deploy, enable staging relay with an empty host, point local at the staging HTTPS origin, and use the same secret on both sides.
- Live UAT search from local is the proof. If AeronFly still returns `IP is not whitelisted`, the remaining step is the vendor whitelist for the staging IPv4.
