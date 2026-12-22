# AeronFly relay

Local travel calls AeronFly through staging so the vendor sees the staging IPv4. The local IP can keep changing.

## Modes

| Host | Relay | Host field | Secret |
| --- | --- | --- | --- |
| Local | On | Staging HTTPS origin | Same shared secret |
| Staging | On | Empty | Same shared secret |

Local outbound calls POST to `{relay-host}/api/dev/aeronfly-relay/forward` with `X-Aeronfly-Relay-Secret`. Staging injects its own AeronFly credentials and calls the vendor over IPv4.

Leave the staging relay host empty. A host value on staging makes that machine a client and it will refuse inbound forwards.

## Settings

Admin → System settings → AeronFly. The secret is write-only. Blank keeps the stored secret.

Ops can also save the same values without printing the secret:

```bash
node ace aeronfly:relay --enable
```

Set `AERONFLY_RELAY_SECRET` in the environment before that command. Staging omits `--host`. Local passes `--host=` plus the staging origin.

## Allowlist

The relay forwards only documented AeronFly HTTPS URLs for flight, hotel, bus, transfer, and insurance. Production URLs stay blocked while `AERONFLY_ALLOW_PRODUCTION` is false.

AeronFly must whitelist the staging IPv4 `217.216.78.36`. The relay cannot succeed until that whitelist includes the staging egress IP. Staging hostname is `travel.latrixworld.in`. The fallback origin `https://travel-test.217.216.78.36.sslip.io` stays available while that hostname is bound.

## First staging boot

```bash
node ace migration:run --force
node ace deploy:sync
node ace staging:bootstrap
```

`staging:bootstrap` runs only when the users table is empty. It syncs roles and creates one admin from `STAGING_BOOTSTRAP_EMAIL` and `STAGING_BOOTSTRAP_PASSWORD`. It does not run `db:seed` and does not create demo retailers.
