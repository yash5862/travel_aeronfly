# CTO role and local CTO login

Product-owner commands for the Latrix Travel CTO account. Implement these in order. Do not invent a second CTO role. Do not change bill-app. Do not call live AeronFly. Do not print secrets or AeronFly credentials.

Bill-app is the source of truth for hidden system roles, the seeded CTO login, and signed-in role-name display. Travel keeps its own flight and travel-product surfaces.

## Hard locks

- The `cto` role row already exists: slug `cto`, name `CTO`, staff, hierarchy `5`, hidden, system. Do not insert a second CTO role.
- `database/seed/core/initial_roles.ts` already grants CTO every active travel permission key. Do not copy bill-app payment keys that travel does not register.
- Keep CTO hidden on `/admin/roles`, the same way bill-app `roles_controller` hides `is_hidden` and `is_system` roles. Do not expose the slug in ordinary UI copy.
- If a user cannot see CTO, the missing piece is the seeded CTO account, plus any missing CTO permissions versus the travel registry. The role row is not missing.
- Seed a local CTO user that matches bill-app CTO seed behavior: hidden system role, staff, can sign in, wallet row exists.
- Travel should match the bill-app CTO login. Copy `SEED_CTO_EMAIL` from bill-app `database/seed/core/seed_identity.ts`. Use the same local seed password bill-app uses for that account. Store both in travel `seed_identity.ts`. Do not paste the password into docs, tests output, or UI copy.
- Existing local databases must get the CTO user without rewriting other users' passwords.
- `deploy:sync` must not run `db:seed`. Do not seed staging or production from this task.
- Hidden role names stay out of ordinary UI copy. A signed-in CTO may see their own role name `CTO` the same way bill-app does. Never show the slug.
- Tests: CTO can sign in, has system settings and roles view, retailer cannot use those staff routes, roles page still hides the CTO slug from ordinary admin.

## Content card

No new page. Roles, settings, profile, and the user menu keep the existing bill-app shells.

---

## 1. Gap table

| Surface | Bill-app today | Travel today | Gap |
| --- | --- | --- | --- |
| CTO role row | Hidden staff system role, hierarchy 5, all active keys | Same row already seeded | None. Do not create another role |
| CTO permissions | Every active bill-app key, including payment keys | Every active travel key | Keep travel keys only. Fill any missing travel keys on the existing `cto` row |
| Roles list | Hides hidden and system roles. No slug column | Same hide rule | Keep hidden. Extend tests so ordinary admin also does not see `cto` |
| Seeded CTO user | `main_seeder.ts` runs `cto_seeder.ts`. Staff can sign in. Wallet row exists | `main_seeder.ts` seeds super admin, admin, and retailer only. No user has `cto` | Seed the CTO user locally |
| Seed identity | `SEED_CTO_EMAIL` in bill-app `seed_identity.ts` | Travel `seed_identity.ts` has no CTO email | Add the bill-app CTO email and local password constant |
| Existing local DB | Core seed is local/fresh only. `deploy:sync` never seeds users | Local users: super admin, admin, retailer, one QA retailer | Add a CTO-only local seed command. Do not rewrite other passwords |
| Signed-in role name | Inertia `roleName` uses `primaryRole()`, so a signed-in CTO sees `CTO` | Inertia `roleName` uses `primaryVisibleRole()`, which drops hidden roles | Share the signed-in user's own role name the bill-app way |
| Ordinary UI copy | Lists, roles page, and member tables hide hidden roles | Same hide rule on lists and roles | Keep hidden names and slugs out of ordinary copy |
| Tests | Core seed includes CTO | Roles tests hide `super_admin`. No CTO sign-in coverage | Add CTO sign-in, settings, roles, retailer 403, and hidden-slug tests |

### What is already true

- Travel `roles` already has `cto`.
- Travel `initial_roles.ts` already defines CTO with `allActivePermissionKeys()`.
- Travel `deploy:sync` already adds missing registry keys onto `super_admin` and `cto`. It does not run `db:seed`.
- Travel roles page already hides `is_hidden` and `is_system` roles.
- Travel `UserHierarchyService.isCto` and `canManageRbac` already treat CTO as a hidden system RBAC manager.
- Travel staff routes `/admin/roles` and `/admin/system-settings` already exist. There is no separate `/cto` URL.

### What this work must not assume

- Do not treat a hidden roles list as proof that no CTO login is needed.
- Do not copy bill-app BBPS, CC Bill, payout, QR, POS, Payment Bridge, or payment permission keys.
- Do not copy bill-app KYC seed helpers. Travel has no KYC onboarding.
- Do not run `db:seed` on an existing local database just to add CTO. Full seed re-syncs role permissions and upserts the other seed users.

---

## 2. Ordered build commands

Implement in this order. Each command is one developer slice. Finish the listed files and tests before starting the next command.

### Command 1 — Keep the existing CTO role and travel permission set

1. Do not insert another `roles` row for CTO.
2. Keep `initial_roles.ts` CTO as: slug `cto`, name `CTO`, staff, hierarchy `5`, hidden, system, every active travel key.
3. Do not add bill-app keys that travel `start/permissions.ts` does not register, including `service.billPay`, `service.gateway`, `payment.*`, BBPS, CC Bill, payout, QR, and POS keys.
4. On an existing local database, missing CTO keys are filled by:

```bash
node ace deploy:sync
```

That command may add missing `cto` permissions. It must not create the CTO user and must not run `db:seed`.

5. Unit coverage: CTO `permissionKeys` include every active travel key, including `admin:role.view`, `admin:systemSettings.view`, `admin:systemSettings.update`, and `member.createAdmin`. They must not include `service.billPay`.

### Command 2 — Seed identity for the local CTO login

1. Add to travel `database/seed/core/seed_identity.ts`:
   - `SEED_CTO_EMAIL` copied from bill-app `SEED_CTO_EMAIL`
   - `SEED_CTO_PASSWORD` matching the bill-app CTO seed password
2. Do not add the CTO email or password to product UI, flash messages, or `.env.example`.
3. Local README seed table may list the CTO login the same way it already lists super admin, admin, and retailer. Keep that table out of ordinary app copy.

### Command 3 — CTO seeder matching bill-app staff seed behavior

Add `database/seed/core/cto_seeder.ts`. Match bill-app CTO seed behavior with travel helpers:

1. Load the existing role with slug `cto`, `is_system` true, `is_hidden` true. Fail if that row is missing. Do not create the role here.
2. Upsert one user by `SEED_CTO_EMAIL`:
   - full name matching bill-app CTO seed
   - phone matching bill-app CTO seed, so email and 10-digit mobile sign-in both work
   - password from `SEED_CTO_PASSWORD` only when the user row is created
   - `parentId` null
   - account active, email verified, phone verified when a phone is set
   - `mustChangePassword` false so `ensureOnboarding` does not block dashboard
3. Sync that user onto the existing `cto` role only.
4. Ensure a wallet row exists with `WalletLedgerService.getOrCreate`. A zero-balance staff wallet is enough. Do not copy bill-app payment opening-balance helpers.
5. If the CTO user already exists, do not rewrite that user's password on a re-run of the CTO-only command. Never rewrite any other user's password.
6. Do not copy bill-app `markStaffUserSeedReady` KYC deletes. Travel has no KYC tables to seed.

Call this seeder from `database/seeders/main_seeder.ts` after `RoleSeeder`, so a fresh local `db:seed` creates the CTO user. Keep only `main_seeder.ts` under `database/seeders/`. Do not add a second auto-run seeder file there.

Fresh local only:

```bash
node ace db:seed
```

Do not run that on staging or production.

### Command 4 — Existing local database gets the CTO user only

Add a local ace command, for example `node ace seed:cto`, that:

1. Requires the existing `cto` role row.
2. Creates the CTO user, role pivot, and wallet row when they are missing.
3. Leaves super admin, admin, retailer, and the QA retailer unchanged, including their passwords.
4. Refuses to run when `NODE_ENV` is production, and is not part of `deploy:sync`.

Existing local database:

```bash
node ace seed:cto
```

If CTO permissions on that database are behind the travel registry, run this first:

```bash
node ace deploy:sync
```

Then run `node ace seed:cto`. Do not use `db:seed`, `db:reset`, or demo seeds to add this user on an existing local database.

Staging and production stay unseeded in this task. A later ops decision can create a real CTO account. This slice does not do that.

### Command 5 — Signed-in CTO sees their own role name

Bill-app shares `roleName` from `hierarchy.primaryRole()`, which includes hidden system roles. A signed-in bill-app CTO therefore sees `CTO` on profile and the user menu.

Travel currently shares `primaryVisibleRole()`, which drops hidden roles, so a signed-in CTO would see no role name.

1. In `app/middleware/inertia_middleware.ts`, set the signed-in `user.roleName` from the actor's primary role name, including hidden system roles. Same rule as bill-app `inertiaUserPayload`.
2. Keep lists, member tables, roles page, permission catalog, and activity copy on visible role names only.
3. Never share or render the slug `cto`.
4. Ordinary admin still must not see `CTO` as a roles-list row.

### Command 6 — Tests

Add or update tests. Do not call live AeronFly. Do not print seed passwords in assertion messages.

Required coverage:

1. CTO can sign in with the seeded email and reach `/dashboard`.
2. Signed-in CTO `GET /admin/system-settings` is 200 and renders the settings page.
3. Signed-in CTO `GET /admin/roles` is 200 and renders the roles page.
4. Signed-in CTO shared props may include role name `CTO`. They must not include slug `cto`.
5. Retailer `GET /admin/roles` and `GET /admin/system-settings` redirect to `/forbidden`.
6. Ordinary admin `GET /admin/roles` still hides system roles: page text does not include `cto`, `CTO`, `super_admin`, or `Super Admin`.
7. Database seed or `seed:cto` creates one user on the existing `cto` role and one wallet row. Role count stays 10.
8. Re-running the CTO-only seed does not change another seed user's password hash.
9. Unit: CTO initial grants include `admin:role.view` and `admin:systemSettings.view`, and exclude bill-app payment keys.

Then run:

```bash
npm test
npm run typecheck
npm run lint
```

### Command 7 — Docs

After the code works, update:

| File | Change |
| --- | --- |
| `docs/auth/business-logic/session-and-roles.md` | Local core seed includes the CTO login. Hidden role names stay out of ordinary UI. Signed-in CTO may see own role name `CTO` |
| `docs/admin/business-logic/roles-and-permissions.md` | Roles list still hides CTO. Signed-in CTO own-name display is allowed |
| `docs/README.md` | Link this product-owner file if other product-owner files are linked |
| `README.md` | Local seed logins include the CTO account |

Do not write the seed password into business-rule docs.

---

## 3. Out of scope

- Creating a second CTO role
- Showing CTO on `/admin/roles`
- Printing slug `cto` in UI copy
- Copying bill-app payment permissions, payment seeders, or KYC seed helpers
- Seeding staging or production
- Running `db:seed` from `deploy:sync`
- Rewriting existing local user passwords
- New `/cto` routes
- Changing bill-app
- Live AeronFly calls
- Printing AeronFly credentials or other secrets

---

## 4. QA checklist

A separate tester runs this list. The builder does not sign off.

- [ ] Local `roles` still has exactly one `cto` row, hidden and system
- [ ] `node ace seed:cto` on the existing local DB creates the CTO user and wallet
- [ ] Super admin, admin, retailer, and QA retailer passwords still work after that command
- [ ] CTO can sign in with email and with the seeded 10-digit mobile
- [ ] CTO can open `/admin/system-settings` and `/admin/roles`
- [ ] Signed-in CTO may see `CTO` on profile or the user menu, never `cto`
- [ ] Admin roles list does not show CTO or the slug
- [ ] Retailer cannot open roles or system settings
- [ ] Fresh local `db:seed` also creates the CTO user
- [ ] `deploy:sync` does not create users and does not run `db:seed`
- [ ] Staging and production were not seeded by this task
- [ ] Tests, typecheck, and lint pass

---

## Command list summary

1. Keep the existing `cto` role. Fill missing travel keys with `node ace deploy:sync` if needed. Do not copy bill-app payment keys.
2. Add bill-app CTO seed identity to travel `seed_identity.ts`.
3. Add a CTO seeder and call it from fresh local `main_seeder.ts`.
4. Existing local DB: `node ace seed:cto`. Do not rewrite other passwords. Do not seed staging or production.
5. Let a signed-in CTO see own role name `CTO`, matching bill-app. Keep ordinary UI free of hidden names and slugs.
6. Test CTO sign-in, settings, roles view, retailer forbid, and hidden roles list.
7. Update session, roles, and local seed docs.

Done only after QA reports the checklist.
