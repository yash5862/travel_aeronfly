# Credentials and service switches

Product-owner commands for AeronFly credential bind, admin-editable supplier settings, and travel service On/Off switches. Implement these in order. Do not invent production credentials, production product paths, or vendor answers. Do not change bill-app. Do not call a live AeronFly host from tests. Do not print secrets.

Bill-app is the source of truth for system-settings layout, secret write-only fields, dashboard On/Off overview, and the confirm-before-off dialog. Travel keeps its own AeronFly supplier and travel-product surfaces.

## Hard locks

- Do not copy BBPS, CC Bill, payout, QR, POS, Payment Bridge, AeronPay settings, or bill-app payment-service cards.
- Tests never call a live AeronFly host. `tests/bootstrap.ts` already blocks transport. Keep that block. Fake transport only.
- Secrets never render in UI, logs, activity meta, or Inertia props. That includes `client-secret`, stored ciphertext, and env secret values.
- Retailer Use keys `service.flight`, `service.hotel`, `service.bus`, `service.transfer`, and `service.insurance` stay out of `database/seed/core/permission_role_grants.ts`.
- Production hosts stay blocked unless `AERONFLY_ALLOW_PRODUCTION=true`. Saving production credentials must not by itself enable production calls. Do not set `AERONFLY_ALLOW_PRODUCTION=true` in this work.
- UAT credentials the user supplied are bound only in local gitignored `.env` by the orchestrator. Do not write those values into docs, commands, source, tests, seeds, or `.env.example`.
- Auth stays `client-Id` and `client-secret` request headers.
- UAT bases stay the published contract bases. The public introduction page now lists Production Base URL `https://api.aeronfly.travel` and flight search path `/api/serviceapi-prod/api/flight/search`. Other production product paths are not confirmed on that page. Do not invent hotel, bus, transfer, or insurance production paths.
- Vendor open questions (IP allowlist, webhooks, idempotency, refund SLA, and the rest of `docs/flights/vendor-open-questions.md`) remain unanswered. Public docs do not close them.
- Reuse `admin:systemSettings.view` and `admin:systemSettings.update`. Do not add a new settings permission key for this work.
- Wallet amounts stay integer paise. Travel debit stays channel `travel`. Heal paths still heal when a service is Off.

## Content card

Settings pages use `SystemSettingsPage` with `profile-layout--settings` and `FormCard` / `profile-card` sections. Import `~/css/profile.css` and `~/css/dashboard_ui.css`. Dashboard home keeps the existing travel stat cards and adds the On/Off overview for staff who can view settings.

---

## 1. Gap table

| Surface | Bill-app today | Travel today | Gap |
| --- | --- | --- | --- |
| Credential source | Provider rows store encrypted client id / secret. Env is not the only later-edit path | `AeronflyClient` and `AeronflyProductClient` read only `AERONFLY_CLIENT_ID` and `AERONFLY_CLIENT_SECRET` from env | Add encrypted DB settings. Env remains fallback. DB value wins when present |
| Credential edit | Admin can rotate secrets later. Blank secret keeps the stored secret | Settings show present/missing only. Recovery text says set env | Admin with `admin:systemSettings.update` can save UAT and production slots without a deploy |
| Client id display | AeronPay BBPS credentials mask client id after save (`••••••••••••` or `Not set`). Orchestrator client id is a Bridge identifier, not this vendor | Settings show `Client id set` / `missing`. Flight search Inertia still receives full `aeronflySupplierStatus()`, including `baseUrl` | Mask client id the AeronPay way. Never put raw client id, secret, or full supplier URL in Inertia props |
| Secret display | Write-only password field. Placeholder `Leave blank to keep current secret`. Value never returned | Secret never shown. No save field | Keep write-only. Blank keeps stored secret. First save may take the env fallback as the stored secret only when the admin leaves the secret blank and env already has one |
| UAT vs production slots | Gateway / BBPS rows carry environment | One env pair for every product and every host | Two credential slots: UAT and production. Active slot is selected separately |
| Active environment | Provider `environment` plus host rules | Default host is UAT. Production hosts blocked unless `AERONFLY_ALLOW_PRODUCTION=true` | Active selector `uat` \| `production`. Selector cannot call production while the host lock is on |
| Production flight URL | N/A | Contract still says production URL unpublished. Host helper already blocks `api.aeronfly.travel` | Record the newly listed flight production base. Keep it blocked. Do not invent other product production paths |
| Production credentials | Issued per environment | None in source. Orchestrator binds UAT in local `.env` only | Production slot stays empty until an admin pastes issued values later. Do not invent them |
| Launch readiness | N/A | `currentLaunchReadiness()` and `launch:check` read env credentials only | Read resolved credentials (DB then env) for the active environment. Still fail closed. Still never print secrets |
| Settings cards | `/admin/system-settings` plus Payment services sidebar | General + Launch readiness. Supplier card is read-only | Add AeronFly credentials page and Travel services page. Keep General minimum-balance save |
| Service start/stop | Payment services On/Off. Off blocks everyone by default. Confirm dialog requires a reason. Dashboard overview for `admin:systemSettings.view` | No global switch. Nav and routes gate only on retailer Use keys | Add flight, hotel, bus, transfer, insurance On/Off. Off blocks everyone. Use key still required. No per-retailer soft-launch exceptions |
| Dashboard overview | `DashboardPaymentServicesOverview` on dashboard for staff who can view settings | Travel stat cards only | Same On/Off overview pattern for the five travel services. Hide it from users without `admin:systemSettings.view` |
| Server enforcement | Off is enforced in availability helpers, not only hidden nav | Search/checkout check Use key and credentials | Off and missing Use key both fail on search and checkout, and on every other retailer vendor call for that product |
| CSS for switches | `payment-active-field` + `payment-service-toggle-card` + dashboard overview CSS | Travel has ConfirmDialog, no switch CSS | Port the bill-app switch and overview CSS. Keep the 500-line CSS file policy |
| Tests | Toggle, secret, and permission coverage | Settings tests assert no secret leak and no payment cards | Add credential, environment-lock, switch, 403, and no-live-call tests. Update the old “no paymentServices” assertion so travel service switches are allowed and payment cards stay absent |

### What is already true

- `system_settings` exists and already stores `minimum_account_balance_paise`.
- Adonis `encryption` is configured with `APP_KEY`. User TOTP already uses it.
- Host lock already blocks `api.aeronfly.travel` and `api.aeronfly.com` unless production is allowed.
- Unit host tests already mention `https://api.aeronfly.travel/api/serviceapi-prod/api/flight` as a blocked URL.
- Admin role has `admin:systemSettings.view` and `admin:systemSettings.update`. Retailer does not.
- Tests already fake or block AeronFly transport.

### What this work must not assume

- Do not treat the public production URL as go-live approval.
- Do not close vendor questions.
- Do not copy bill-app per-retailer “Allow while platform Off” exceptions.
- Do not add `member.paymentServices.*`.

---

## 2. Ordered build commands

Implement in this order. Each command is one developer slice. Finish the listed files, routes, and tests before starting the next command.

Do not write UAT or production credential values into any committed file. After the code lands, the running app reads UAT credentials from gitignored `.env` until an admin saves DB settings.

### Command 1 — Resolve credentials from encrypted settings, then env

Add a single resolver used by flight client, product client, settings, and launch readiness.

1. Add setting keys in `app/constants/system/system_setting_keys.ts` (create the file if missing):
   - `aeronfly_active_environment` — `uat` or `production`. Default `uat`.
   - `aeronfly_uat_client_id_encrypted`
   - `aeronfly_uat_client_secret_encrypted`
   - `aeronfly_production_client_id_encrypted`
   - `aeronfly_production_client_secret_encrypted`
   - `travel_flight_enabled`, `travel_hotel_enabled`, `travel_bus_enabled`, `travel_transfer_enabled`, `travel_insurance_enabled` — default `true`
   - matching `*_disabled_reason` keys, default empty
2. Encrypt client id and client secret with Adonis `encryption` before `SystemSetting.updateOrCreate`. Decrypt only inside the resolver. Never log plaintext or ciphertext.
3. Resolution order for the **active** environment:
   - If the encrypted DB value for that slot decrypts to a non-empty string, use it.
   - Else fall back to env:
     - UAT slot: `AERONFLY_CLIENT_ID` and `AERONFLY_CLIENT_SECRET`
     - Production slot: optional `AERONFLY_PRODUCTION_CLIENT_ID` and `AERONFLY_PRODUCTION_CLIENT_SECRET`. Add those two keys to `start/env.ts` as optional. Leave them empty in `.env.example`. Do not add real values.
4. Keep current `AERONFLY_CLIENT_ID` / `AERONFLY_CLIENT_SECRET` as the UAT env fallback so the orchestrator bind keeps working.
5. Change `credentials()` in `app/services/aeronfly/aeronfly_client.ts` and `app/services/aeronfly/product_client.ts` to call the resolver. Make `aeronflySupplierStatus()` and `aeronflyProductStatus()` async if the resolver is async.
6. Missing credentials still throw `AeronflyConfigError` and still skip the vendor call.
7. Public status objects may include `hasClientId`, `hasClientSecret`, `configured`, `host` as hostname only, and `hostError`. They must not include client id, secret, ciphertext, or full base URL.

No settings UI in this command. Existing env-only tests must still pass with the fake transport.

### Command 2 — Host and environment lock

1. Keep `resolveAeronflyFlightBase` and `resolveAeronflyProductBase` as the only host gates.
2. Document, in host constants only:
   - Production API origin listed on the public introduction page: `https://api.aeronfly.travel`
   - Flight production base derived from that page: `https://api.aeronfly.travel/api/serviceapi-prod/api/flight`
3. Active environment `uat` always resolves UAT bases, even if production credentials exist.
4. Active environment `production` may be stored, but a vendor call still goes through the host lock:
   - If `AERONFLY_ALLOW_PRODUCTION` is not true, refuse the call with the existing production-blocked error. Do not fall back to UAT silently after the admin selected production. Show the block on settings and launch readiness.
   - If production is allowed later, flight may use the documented production flight base only when that URL is explicit. Hotel, bus, transfer, and insurance stay on documented UAT bases until those production paths are confirmed in writing.
5. Saving production credentials, or selecting production in settings, must not set `AERONFLY_ALLOW_PRODUCTION`.
6. `PUT` that tries to set active environment to `production` while the lock is on must fail validation or flash an error and leave the stored environment on `uat`.
7. Update `app/helpers/launch/current_readiness.ts` so credentials come from the resolver, not env alone. `launch:check` stays fail-closed. Production blocked stays true while the lock is on. Vendor questions stay open.

### Command 3 — Settings UI for UAT and production credential slots

1. Add sidebar items in `inertia/components/admin/SystemSettingsSidebar.tsx`:
   - `AeronFly` → `/admin/system-settings/aeronfly`
   - `Travel services` → `/admin/system-settings/travel-services`
   Keep General and Launch readiness.
2. Routes in `start/routes/admin.ts`:
   - `GET /admin/system-settings/aeronfly` — `admin:systemSettings.view`
   - `PUT /admin/system-settings/aeronfly` — `admin:systemSettings.update`
3. Page `inertia/pages/admin/system_settings/aeronfly.tsx` with two `FormCard`s: UAT credentials and Production credentials, plus an active-environment card.
4. Each credential card:
   - Client id: after save, show the AeronPay mask `••••••••••••` when set, otherwise `Not set`. Do not put the real client id in Inertia props. On edit, use a password-style or empty field. A blank client id keeps the stored client id.
   - Client secret: write-only `type="password"` `autoComplete="new-password"`. Placeholder `Leave blank to keep current secret` when a secret is stored for that slot (DB or env fallback). Never echo the secret.
   - Show present/missing only. Never show env var values.
5. Active environment selector:
   - Options: UAT, Production.
   - Production option is disabled in the UI while the host lock is on, with copy that production hosts stay blocked until `AERONFLY_ALLOW_PRODUCTION` is true.
   - Server still rejects a production selection while the lock is on.
6. View-only roles with `admin:systemSettings.view` see the cards and no save button. Users without view get 403.
7. Activity log on save: action `system_settings_update`, description such as `Updated AeronFly credentials`. Meta may include which slot changed and whether client id/secret are now present. Meta must not include credential values, ciphertext, or request bodies that contain secrets.
8. Keep General minimum-balance save on `/admin/system-settings`. Update the supplier card there to hostname + present/missing, still no secrets.
9. Launch readiness page keeps Ready / Not ready and still never prints secrets. Credentials present means the **active** resolved pair is present.

`.env.example` comments may say credentials can also be saved in admin settings. Leave credential values empty.

### Command 4 — Travel service On/Off switches

Match bill-app payment-service switch behavior. Do not copy payment products.

1. Routes:
   - `GET /admin/system-settings/travel-services` — `admin:systemSettings.view`
   - `PUT /admin/system-settings/travel-services/:service` — `admin:systemSettings.update`, `service` in `flight|hotel|bus|transfer|insurance`
2. Page uses the same switch row pattern as bill-app `PaymentServiceToggleRow`:
   - On/Off badge
   - checkbox switch
   - turning **on** saves immediately
   - turning **off** opens ConfirmDialog, requires a non-empty reason (max 240), presets such as `Outside business hours`, `Scheduled maintenance`, `Supplier downtime`
   - Off card shows the banner reason
3. Default every travel service to On when the setting row is missing.
4. Off blocks that service for everyone, including staff. Retailer Use key is still required when the service is On. A retailer with the Use key cannot search or checkout while the service is Off. A user without the Use key still cannot use the service when it is On.
5. Do not add per-retailer exceptions, service manager, or Members → Payment services.
6. Port bill-app switch CSS into travel profile/dashboard CSS. Keep each CSS file at or under 500 lines. Run `npm run css:audit`.
7. Activity log: enabled/disabled + service key + reason. No secrets.

### Command 5 — Dashboard overview

1. `PagesController.dashboard` loads a travel-services overview only when the actor has `admin:systemSettings.view`. Same gate bill-app uses for `paymentServicesOverview`.
2. Add `inertia/components/dashboard/DashboardTravelServicesOverview.tsx` modeled on bill-app `DashboardPaymentServicesOverview`, without BBPS, gateway, QR, POS, or payout rows.
3. Overview lists flight, hotel, bus, transfer, insurance with On/Off, disabled reason, and the same switch + confirm-off behavior when `admin:systemSettings.update` is present. View-only settings staff see On/Off and cannot toggle.
4. Manage link goes to `/admin/system-settings/travel-services`.
5. Retailers and other users without settings view do not receive the overview prop.
6. Keep existing booking/wallet stat cards.

### Command 6 — Server enforcement and nav

Off must fail on the server. Hidden nav is not enough.

1. Add `assertTravelServiceAvailable(service)` (or equivalent). Throw or flash a clear unavailable error that includes the stored reason when present. Do not call AeronFly after that failure.
2. Enforce on every retailer vendor path for that product:
   - Flight: `GET /flights`, `POST /flights/search`, quote, checkout
   - Hotel: search, locations, poll, rooms, prebook, checkout
   - Bus: search, select, checkout
   - Transfer: search, checkout
   - Insurance: search, checkout
3. Keep existing `middleware.authorize('service.*')` on those routes. Order: auth, Use key, then global On/Off, then credentials/host.
4. When a service is Off, hide that product from the retailer Services menu. Staff report pages stay reachable with the report key.
5. Heal paths stay open: booking show, reconcile, cancel-status poll, and staff report views. A timeout stays awaiting. Turning a service Off must not skip refund or reconcile.
6. Cancel of an existing booking may stay available to the owner so an in-flight booking is not stranded. New search and checkout stay blocked.
7. Search pages receive public supplier status only: `configured`, `hostError`, and service-unavailable copy. Stop passing full `baseUrl` from `FlightsController.index`.
8. Share travel service enabled flags to Inertia the same way bill-app shares payment enabled flags, without payment keys.

### Command 7 — Tests, leak checks, no live supplier calls

Add or update tests. Keep `blockAeronflyTransportForTests()` as the default. Use fake transport only when a test must prove a call was attempted or skipped.

Required coverage:

1. Unit: resolver prefers DB over env; env fallback works; production slot empty stays missing; decrypt failure fails closed without printing the value.
2. Unit: active `production` with lock on cannot resolve a production host.
3. Unit: host helper still blocks `https://api.aeronfly.travel/api/serviceapi-prod/api/flight` when production is not allowed.
4. Functional: admin can save UAT credentials; GET settings HTML and Inertia payload do not contain the saved secret, the saved client id, `AERONFLY_CLIENT_SECRET`, or ciphertext.
5. Functional: blank secret on a second save keeps the stored secret; a later fake search uses the kept secret (assert the fake transport received a non-empty `client-secret` header, and assert the test output / activity meta do not contain the secret).
6. Functional: retailer `PUT` credentials or toggle returns 403 / forbidden redirect.
7. Functional: view-only settings user can GET the pages and cannot save. If no seeded role is view-only, deny `admin:systemSettings.update` on an admin user for that assertion.
8. Functional: `PUT` active environment `production` while lock is on does not change stored environment to a calling state, and a search still uses UAT or stays blocked. Fake transport must not see `api.aeronfly.travel`.
9. Functional: saving production credentials does not enable production calls.
10. Functional: flight Off blocks `POST /flights/search` and `POST /flights/quotes/:id/checkout` for a retailer who still has `service.flight`. Fake transport is not called. Repeat the search/checkout block for hotel, bus, transfer, and insurance.
11. Functional: service On still requires the Use key.
12. Functional: dashboard includes the overview for admin and omits it for retailer.
13. Functional: turning off without a reason is rejected.
14. Update `tests/functional/settings.spec.ts`: secrets still absent; payment/AeronPay/BBPS cards still absent; travel service settings routes exist.
15. `launch:check` / readiness unit tests use resolved credentials and still fail closed when vendor answers are missing.
16. Tests must not read or print real `.env` credential values. Use fixture strings such as `test-client` and `test-secret`.

Then run:

```bash
npm test
npm run typecheck
npm run lint
npm run css:audit
npm run build
```

### Command 8 — Docs and deploy notes

After the code works, update business-rule docs listed in section 5. Do not paste credential values.

If a migration is added, it must be additive. Existing DBs apply it with:

```bash
node ace deploy:sync --force
```

This feature needs no new permission keys. Do not add retailer Use keys to `permission_role_grants.ts`. Do not run `db:seed` or `db:reset` on staging or production.

Do not set `AERONFLY_ALLOW_PRODUCTION=true`. Do not create `docs/flights/vendor-answers.md`.

---

## 3. Out of scope

- Writing or rotating the user-supplied UAT credentials in git, docs, or `.env.example`
- Inventing production client id or client secret
- Setting `AERONFLY_ALLOW_PRODUCTION=true` or calling production
- Inventing hotel, bus, transfer, or insurance production URLs
- Closing vendor questions or writing `docs/flights/vendor-answers.md`
- IP allowlist, webhook receiver, idempotency keys, or refund SLA automation
- BBPS, CC Bill, payout, QR, POS, Payment Bridge, AeronPay, or bill-app payment-service cards
- Per-retailer service exceptions or a service-manager clone
- New permission keys
- Changing wallet debit, refund, or awaiting rules
- Live supplier calls from tests, CI, or `launch:check`
- Changing bill-app

---

## 4. QA checklist

A separate QA agent runs this list. The builder does not mark the work done.

### Credentials

- [ ] With only gitignored env credentials present, search can configure against UAT using fake transport in tests and the real client in local runtime
- [ ] Admin can save UAT client id and secret on `/admin/system-settings/aeronfly`
- [ ] Admin can save production slot values without enabling production calls
- [ ] Blank secret keeps the stored secret
- [ ] Blank client id keeps the stored client id
- [ ] Settings, launch readiness, dashboard, search pages, activity meta, and logs never show secret, raw client id, or ciphertext
- [ ] Client id after save is masked the AeronPay way
- [ ] View-only settings user sees cards and no save
- [ ] Retailer gets 403 on settings credential routes

### Environment lock

- [ ] Default active environment is UAT
- [ ] Production selector cannot be saved while `AERONFLY_ALLOW_PRODUCTION` is not true
- [ ] Saving production credentials does not flip the lock or the active environment
- [ ] Fake transport never receives `api.aeronfly.travel` during this work
- [ ] Hotel, bus, transfer, and insurance still use documented UAT bases
- [ ] `launch:check` still exits 1 while vendor questions are open
- [ ] Launch readiness still shows production blocked

### Service switches

- [ ] Settings and dashboard show On/Off for flight, hotel, bus, transfer, and insurance
- [ ] Turning off asks for confirmation and a reason, same as bill-app
- [ ] Off blocks search and checkout for a retailer who still has the Use key
- [ ] Direct POST to search or checkout still fails when the nav item is hidden
- [ ] On still requires the retailer Use key
- [ ] Dashboard overview appears for admin and not for retailer
- [ ] View-only settings staff see On/Off and cannot toggle
- [ ] Reconcile of an awaiting booking still works while the service is Off

### Safety and bill-app parity

- [ ] No BBPS, CC Bill, payout, QR, POS, or Payment Bridge settings cards
- [ ] Retailer Use keys are still absent from `permission_role_grants.ts`
- [ ] Tests, typecheck, lint, `css:audit`, and production build pass
- [ ] Tests never call a live AeronFly host
- [ ] Signed-in user without permission gets 403
- [ ] Settings pages keep inner scroll (`dash-scroll-page`) and do not clip

### Browser

- [ ] Admin opens AeronFly settings, saves UAT slot, reloads, sees masked client id and secret-on-file, never the values
- [ ] Admin turns flight Off, confirms with a reason, dashboard shows Off, retailer search is blocked
- [ ] Admin turns flight On, retailer with `service.flight` can open search again
- [ ] Denied role cannot open the new settings pages

---

## 5. Business rules to log

After implementation, write or update these files with the safe-change rule template: invariant, happy path, failure / stuck shape, recovery, ops visibility, do-not, code anchors, tests, changed date.

| File | Rules to record |
| --- | --- |
| `docs/admin/business-logic/system-settings.md` | Encrypted UAT and production credential slots. Env fallback. Blank secret keeps stored secret. Client id masked. Active environment cannot call production while the host lock is on. Travel service On/Off cards. Still no payment, AeronPay, payout, BBPS, or bridge toggles. Secrets never rendered |
| `docs/flights/aeronfly-contract.md` | Public introduction page now lists Production Base URL `https://api.aeronfly.travel` and flight search `/api/serviceapi-prod/api/flight/search`. Other production product paths remain unconfirmed. Host stays blocked until `AERONFLY_ALLOW_PRODUCTION=true`. Auth headers unchanged |
| `docs/flights/business-logic/search-and-quote.md` | Credentials resolve from encrypted settings, then env. Search requires `service.flight` and flight service On. Missing credentials still stop the vendor call |
| `docs/travel/business-logic/hotel-bus-transfer-insurance.md` | Each product needs its Use key and its global On switch. Production paths stay unpublished |
| `docs/operations/business-logic/launch-readiness.md` | Readiness uses resolved active credentials. Saving production credentials does not make launch ready. Vendor questions stay open. Production stays blocked |
| `docs/operations/production-soft-launch.md` | Production URL is now listed on the public intro page and still not a go-live approval. Production credentials are not invented. Lock stays on |
| `docs/wallet/business-logic/debit-and-ticket.md` | Service Off blocks new checkout. It does not skip debit-heal, awaiting, or refund rules |
| `docs/product-locks.md` | Optional short note that production flight URL is now listed publicly and still locked. Do not weaken the written-confirmation rule for credentials, allowlist, webhooks, idempotency, or refund SLA |

Do not log credential values in those files.

### Closing note for the builder

When the slice is ready for QA, list: rules touched, heal-path check (Off does not strand awaiting bookings), ops visibility (settings + dashboard On/Off + launch readiness), tests run, docs updated. Do not claim done before the QA agent reports.
