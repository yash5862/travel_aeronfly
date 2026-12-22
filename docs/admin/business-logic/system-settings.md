# System settings

### Rule: travel settings cards
- **Invariant:** `/admin/system-settings` shows General, AeronFly, Travel services, and Launch readiness. Secrets are never rendered. There are no payment, AeronPay, payout, BBPS, or bridge toggles. The AeronFly page also holds the relay switch, host, and write-only secret.
- **Happy path:** Admin opens settings, sees Ready or Not ready, hostname, credentials present or missing, production blocked, and vendor questions. Optional minimum account balance is entered in rupees and stored as paise. Travel debit and transfer honor that spendable floor.
- **Failure / stuck shape:** View-only roles see cards and no save button. `/admin/settings` redirects here.
- **Recovery:** Save missing credentials on `/admin/system-settings/aeronfly`, or leave the env fallback in place. Do not paste secrets into logs or docs.
- **Ops visibility:** Launch readiness stays fail-closed. Activity log records settings updates without credential values.
- **Do not:** Print `AERONFLY_CLIENT_SECRET`, client secret values, raw client id, or ciphertext. Do not add payment service cards.
- **Code anchors:** `app/controllers/admin/system_settings_controller.ts`, `inertia/pages/admin/system_settings/edit.tsx`, `inertia/pages/admin/system_settings/aeronfly.tsx`
- **Tests:** `tests/functional/settings.spec.ts`, `tests/functional/aeronfly_settings.spec.ts`
- **Changed:** 2026-12-21 — encrypted credential slots and travel service switches

### Rule: encrypted AeronFly credential slots
- **Invariant:** UAT and production each have an encrypted client id and client secret. The resolver decrypts only inside credential resolution. DB values win when they decrypt to a non-empty string. Env is the fallback: UAT uses `AERONFLY_CLIENT_ID` / `AERONFLY_CLIENT_SECRET`; production uses optional `AERONFLY_PRODUCTION_CLIENT_ID` / `AERONFLY_PRODUCTION_CLIENT_SECRET`. Decrypt failure fails closed.
- **Happy path:** Admin with `admin:systemSettings.update` saves a slot. Blank client id keeps the stored client id. Blank secret keeps the stored secret. First save may persist the env fallback when the admin leaves a field blank and env already has a value. After save, client id is masked as `••••••••••••` or shown as `Not set`.
- **Failure / stuck shape:** Missing credentials stop the vendor call. Settings show present or missing only.
- **Recovery:** Paste issued values on the AeronFly settings page. Do not invent production credentials.
- **Ops visibility:** Activity meta may record which slot changed and whether client id or secret are present. Meta never includes credential values, ciphertext, or request bodies that contain secrets.
- **Do not:** Return secrets in Inertia props, HTML, logs, or activity meta. Do not set `AERONFLY_ALLOW_PRODUCTION=true` by saving credentials.
- **Code anchors:** `app/helpers/aeronfly/credentials.ts`, `app/constants/system/system_setting_keys.ts`
- **Tests:** `tests/unit/aeronfly_credentials.spec.ts`, `tests/functional/aeronfly_settings.spec.ts`
- **Changed:** 2026-12-21 — encrypted settings with env fallback

### Rule: active environment and host lock
- **Invariant:** Default active environment is `uat`. Active `uat` always resolves UAT bases. Active `production` may be stored only when `AERONFLY_ALLOW_PRODUCTION=true`. While the lock is on, a production selection is rejected and stored environment stays `uat`. Vendor calls still go through `resolveAeronflyFlightBase` and `resolveAeronflyProductBase`.
- **Happy path:** Search uses the UAT host. Saving production credentials does not enable production calls.
- **Failure / stuck shape:** Production host stays blocked. Settings and launch readiness show the block.
- **Recovery:** Keep UAT selected until production is allowed and vendor answers exist in writing.
- **Ops visibility:** Launch readiness reports production blocked while the lock is on.
- **Do not:** Fall back to UAT silently after production is selected. Do not invent hotel, bus, transfer, or insurance production paths.
- **Code anchors:** `app/helpers/aeronfly/host.ts`, `app/helpers/aeronfly/active_host.ts`
- **Tests:** `tests/unit/aeronfly_host.spec.ts`, `tests/functional/aeronfly_settings.spec.ts`
- **Changed:** 2026-12-21 — active environment selector with host lock

### Rule: travel service On/Off
- **Invariant:** Flight, hotel, bus, transfer, and insurance each have a global On/Off switch. Missing setting rows default to On. Off blocks that service for everyone. Retailer Use keys are still required when the service is On. There are no per-retailer exceptions.
- **Happy path:** Turning On saves immediately. Turning Off requires a confirm dialog and a non-empty reason of at most 240 characters.
- **Failure / stuck shape:** Search and checkout fail on the server when the service is Off, even if the retailer still has the Use key. Hidden nav is not the only gate.
- **Recovery:** Turn the service On from Travel services settings or the dashboard overview.
- **Ops visibility:** Settings and the dashboard overview show On/Off and the stored reason. Activity log records enabled or disabled, service key, and reason.
- **Do not:** Copy payment, AeronPay, payout, BBPS, or bridge toggles. Do not add retailer Use keys to `permission_role_grants.ts`.
- **Code anchors:** `app/helpers/travel/service_availability.ts`, `inertia/pages/admin/system_settings/travel_services.tsx`
- **Tests:** `tests/functional/travel_services.spec.ts`
- **Changed:** 2026-12-21 — travel service switches

### Rule: AeronFly relay
- **Invariant:** Local client mode is on only when relay is enabled and both host and secret are set. Staging host mode is on when relay is enabled and host is empty. Staging injects its own vendor credentials. The relay secret is never rendered.
- **Happy path:** Local search, quote, book, hotel, bus, transfer, and insurance calls go through `{relay-host}/api/dev/aeronfly-relay/forward`. Staging calls AeronFly from its IPv4.
- **Failure / stuck shape:** Disabled relay returns 503. Bad secret returns 401. A foreign URL returns 400. A client host refuses inbound forwards. Incomplete local client settings stop the vendor call with a settings message.
- **Recovery:** Save the same secret on staging and local. Leave staging host empty. Ask AeronFly to whitelist the staging IPv4.
- **Ops visibility:** Relay forwards write redacted `aeronfly_api_logs` rows with endpoint `relay_forward`. Activity meta records enabled, host present, and secret present.
- **Do not:** Forward caller vendor credentials. Loop staging back to itself. Print the relay secret.
- **Code anchors:** `app/helpers/aeronfly/relay.ts`, `app/helpers/aeronfly/handle_relay_forward_request.ts`
- **Tests:** `tests/unit/aeronfly_relay.spec.ts`, `tests/functional/aeronfly_relay.spec.ts`
- **Changed:** 2026-12-22 — staging relay for local AeronFly calls
