# Admin parity commands

Product-owner commands for Latrix Travel shared account work. Implement these in order. Do not invent routes, permission keys, or public registration. Do not change bill-app. Do not call live AeronFly. Do not print secrets.

Bill-app is the source of truth for shared account, member, staff, admin, audit, wallet, profile, and dashboard shell behavior. Travel keeps its own flight and travel-product surfaces.

## Hard locks

- Shared permission keys keep bill-app names: `account.*`, `member.*`, `employee.*`, `admin:role.*`, `admin:permission.*`, `admin:systemSettings.*`, `audit:activityLog.view`, `audit:accountStatus.view`.
- Role slugs stay: `super_admin`, `cto`, `admin`, `operation_supervisor`, `finance_manager`, `kyc_manager`, `super_distributor`, `master_distributor`, `distributor`, `retailer`.
- Do not copy BBPS, CC Bill, payout, QR, POS, Payment Bridge, commission schemes for those products, KYC/QR/POS verification queues, or AeronPay settings.
- Bill-app has no public self-signup. Map “signup” to bill-app member create/invite plus `/account/set-password/:token`.
- Do not expose `super_admin`, hidden system roles, or internal role slugs in UI copy.
- Wallet amounts are integer paise. Travel debit and refund stay channel `travel`. Admin load uses `admin`. Transfer, revert, lock, and unlock use `wallet` or `system` the same way bill-app does.
- Retailer Use keys `service.flight`, `service.hotel`, `service.bus`, `service.transfer`, and `service.insurance` stay out of `permission_role_grants.ts`.

## Content card

Bill-app has no class named `content-card`. The content card is `profile-card` / `FormCard` inside `.dashboard-content`. List pages use `AdminListPage`. Form pages use `AdminFormPage` + `FormCard`. Settings use `SystemSettingsPage` with `profile-layout--settings` and `profile-card` sections. Import `~/css/profile.css` and `~/css/dashboard_ui.css` on those pages.

---

## 1. Gap table

| Surface | Bill-app today | Travel today | Gap |
| --- | --- | --- | --- |
| Dashboard shell | `DashboardLayout` + `DashboardTopBar` + `DashboardSidebar` with grouped `<details>` sub-menus, theme toggle, user menu, wallet popup | Flat `inertia/layouts/dashboard.tsx` with top-level links only. No user menu, no sub-menus, no wallet header | Rebuild shell to bill-app grouped left menu. Keep travel product links. Drop bill-app payment menus |
| Content card | Pages render inside `.dashboard-content` using `profile-card` / `FormCard` / `AdminListPage` | Travel pages use `travel-page-title` and `travel-stat` with no `profile-card` | Port `profile.css`, form kit, `AdminListPage`, `AdminFormPage`, `FormCard`. Wrap new admin pages in those shells |
| Members menu | Members `<details>`: Admins, Member Tree, Super Distributor, Master Distributor, Distributor, Retailer. Gated by `member.view` + `canViewMembersMenu` | No members routes or pages | Add full member manager |
| Employees menu | Employees `<details>`: Operation Supervisor, Finance Manager, KYC Manager. Gated by `employee.view` | No employees routes | Add `/employees/*` reusing member pages |
| Member create / signup | `GET /members/create?role=`, `POST /members/store.json`, invite via password-setup link. No `/register` | Seeded users only | Implement create/invite. Do not add public signup |
| Invite set-password | `GET/POST /account/set-password/:token` | Missing | Add guest set-password pages |
| Forgot password | `/forgot-password` flow | Missing | Add bill-app forgot-password routes |
| Member tree | `GET /members/tree` + `/members/tree/*.json` | Missing | Add tree page and JSON |
| Member tiers | `/members/super-distributors`, `/members/master-distributors`, `/members/distributors`, `/members/retailers` + browse + CSV export | Missing | Add tier lists |
| Admins list | `/members/admins` staff-only | Missing | Add admins list |
| Member edit | `/members/:id/edit` plus password, parent, role, 2FA, TPIN tabs. Payment-services and KYC tabs exist in bill-app | Missing | Add edit without payment-services or KYC tabs |
| Member status actions | lock, unlock, deactivate, reactivate, resend invite, reset password, reset 2FA, reset TPIN | Missing | Add the same routes and permission keys |
| Member wallet modal | `GET /members/:id/wallet.json` | Missing | Add wallet JSON + `MemberWalletModal` |
| Downline summary | `GET /members/:id/downline-summary.json` gated by `account.viewMemberDownlineSummary` | Permission exists, route missing | Add JSON + modal. No payment-mix columns |
| Per-member permissions | `GET/PUT/DELETE /admin/members/:id/permissions` | Columns `permissions` and `denied_permissions` exist. No routes or drawer | Add override routes and `PermissionDrawer` |
| Account / wallet manager | `/account` My Ledger. `POST /account/load`, `/transfer`, `/revert`, `/lock`, `/unlock`. Amounts in paise. TPIN required. Load credits the actor’s own wallet | `/wallet` read-only ledger. `/admin/wallet-load` credits another member by email and rupees, no TPIN | Move to bill-app account routes. Keep travel debit channel `travel` |
| Member ledger | `/member-ledgers`, `/members/:id/ledger`, export | Missing | Add lookup, show, export |
| Profile tab | `/dashboard/profile`, password, 2FA, TPIN, sessions. KYC tab is payment onboarding | No profile pages. Top bar shows name only | Add profile, password, 2FA, TPIN, sessions. Skip KYC tab |
| User account menu | Avatar menu → My Profile, Log out | Name + Sign out in top bar | Port `UserAccountMenu` without POS TID copy |
| Roles | `/admin/roles`, `/admin/roles/:id/edit`, `PUT /admin/roles/:id`. Grouped list, no slug column in UI copy | `/admin/roles` read-only table that shows **Slug** | Add edit, hide slugs and hidden roles from ordinary admin copy |
| Permission catalog | `/admin/permissions` | Missing | Add catalog page |
| Settings | `/admin/system-settings` with content cards. Payment, AeronPay, payout, BBPS relay, backups, bridge | `/admin/settings` launch-readiness stats, no cards, no save | Real settings page: launch readiness + travel-relevant general settings only |
| Audit menu | Activity logs, account status history, plus payment-only logs | Flight API logs at `/admin/flight-api-logs`. No activity or status history | Add Audit submenu: activity logs, account status history, flight API logs |
| Activity logging | `middleware.logActivity()` on authenticated groups. `activity_logs` table | No table, no middleware | Add table, service, middleware, list page |
| Account status history | `account_status_audit_logs` written on lock/unlock/deactivate/reactivate | Status values exist. No history table | Add table and timeline page |
| Hierarchy | `users.parent_id` | Users table has no `parent_id` | Add parent, invite, profile, TPIN, 2FA columns |
| Onboarding gate | `ensureOnboarding()` after login | Login goes straight to dashboard | Add a travel onboarding gate that skips KYC. Require password set. Require TPIN before wallet mutations |
| Shared props | `userPermissions`, `memberNav`, `employeeNav`, `canViewMembersMenu`, role name, profile picture | `userPermissions` and basic user only | Share nav and profile props |
| Route layout | Split `start/routes/*.ts` | Single `start/routes.ts` | Split new domains into route files. Keep existing travel routes working |
| UI copy | Role **names** only | Roles page shows slug | Remove slug from user-facing tables |
| Tests | Functional coverage of members, account, audit, roles | Tests hit `/wallet`, `/admin/wallet-load`, `/admin/settings`, `/admin/roles`, `/admin/flight-api-logs` | Keep redirects so old URLs still resolve during the cutover, then update tests |

### Permission keys already in travel

Travel `start/permissions.ts` already registers the shared keys needed for this work, including `member.*`, `employee.*`, `account.*`, `admin:role.*`, `admin:permission.*`, `admin:systemSettings.*`, `audit:activityLog.view`, `audit:accountStatus.view`, and `audit:flightApiLog.view`. Do not rename them. Do not add bill-app payment keys.

### Seed grants already in travel

Keep current travel grants in `database/seed/core/initial_roles.ts`. Finance manager already has `account.load` in travel. Do not copy bill-app payment grants onto travel roles. `member.deactivate` stays reserved for hidden system roles unless a later grant says otherwise, matching bill-app.

---

## 2. Ordered build commands

Implement in this order. Each command is one developer slice. Finish the listed files, routes, and tests before starting the next command.

### Command 1 — Schema for shared account work

Add migrations. Do not edit old migrations.

1. Alter `users`:
   - `parent_id` unsigned nullable FK to `users.id`
   - `must_change_password` boolean default false
   - `unverified_email`, `email_verified`, `phone_verified`
   - `profile_picture`
   - `state`, `city`, `pincode`, `address`
   - `tpin`, `tpin_changed_at`
   - TOTP columns required by the same persona/TOTP package bill-app uses
2. Create `account_password_setups` (or the bill-app equivalent table) for invite and admin reset tokens.
3. Create `password_reset_tokens` if forgot-password needs it.
4. Create `activity_logs` with the bill-app columns: `user_id`, `action`, `description`, `ip_address`, `user_agent`, `meta`, `created_at`.
5. Create `account_status_audit_logs` with `user_id`, `actor_id`, `action`, `reason`, `created_at`.
6. Create `user_sessions` with the bill-app columns needed to list and revoke sessions. Location columns may exist; do not add bill-app location-enforcement gates in this pass.
7. Create `account_favorites` if My Ledger favorites ship with Command 8.
8. Create `system_settings` (or equivalent) for travel-relevant general settings in Command 11.

Update `User` model relations: `parent`, `children`. Seed `parent_id` for the retailer under the admin.

### Command 2 — Dashboard shell, content card, shared props

1. Port bill-app shell pieces into travel:
   - `inertia/components/dashboard/DashboardSidebar.tsx`
   - `inertia/components/dashboard/DashboardTopBar.tsx`
   - `inertia/components/dashboard/UserAccountMenu.tsx`
   - `inertia/components/dashboard/icons.tsx`
   - `inertia/components/members/MembersSidebarLinks.tsx`
   - `inertia/components/employees/EmployeesSidebarLinks.tsx`
   - `inertia/lib/admin_nav.ts`
   - `inertia/lib/audit_nav.ts`
   - `inertia/lib/nav_pathname.ts`
2. Replace `inertia/layouts/dashboard.tsx` with the bill-app shell: top bar, grouped sidebar, `.dashboard-main` > `.dashboard-content`.
3. Copy missing CSS: `profile.css` and splits, `members.css`, `wallet.css`, `rbac_users.css`. Keep each CSS file at or under 500 lines (`npm run css:audit`).
4. Port form kit: `FormCard`, `FormStack`, `FormInput`, `FormActions`, `DashboardButton`, `AdminListPage`, `AdminFormPage`, `DashboardBreadcrumb`, `Guard`.
5. Extend `inertia/app.tsx` `usesDashboardLayout()` with prefixes: `members/`, `employees/`, `audit/`, `account/`.
6. Share from `app/middleware/inertia_middleware.ts`:
   - `user.roleName` (display name, never slug)
   - `user.profilePicture`, `user.initials`
   - `canViewMembersMenu` using the bill-app rule: `member.view` and (staff or employee or hierarchy level `< 50`)
   - `memberNav` with tree, visible tiers, and Admins for staff
   - `employeeNav` when `employee.view`
   - `accountBalance` / spendable for the header wallet
7. Sidebar groups for travel:
   - Dashboard
   - Services: Flights, Hotels, Buses, Transfers, Insurance (existing Use keys)
   - Bookings
   - Reports: existing travel report links
   - Account: My Ledger (`/account`), Member Ledger (`/member-ledgers`)
   - Members: bill-app `MembersSidebarLinks`
   - Employees: bill-app `EmployeesSidebarLinks`
   - Audit: Activity logs, Account status history, Flight API logs
   - Administration: Roles, Permissions, System settings
   - Logout
8. Do not add Services payment links, Payments catalog, Verification, Customers, or bill-app report groups.
9. Top bar: menu button, brand, wallet popup when `account.view`, theme toggle, user menu. No Load Balance QR/POS flows. Admin load lives on My Ledger.

### Command 3 — Auth invite, set-password, forgot-password

Bill-app signup is member create + invite. Implement:

| Method | Path | Auth | Page / result |
| --- | --- | --- | --- |
| GET | `/account/set-password/:token` | guest | `auth/account_set_password` |
| POST | `/account/set-password/:token` | guest | set password, sign in or send to login |
| GET | `/forgot-password` | guest | `auth/forgot_password` |
| POST | `/forgot-password` | guest | send reset |
| GET | `/forgot-password/verify` | guest | verify form |
| POST | `/forgot-password/verify/email` | guest | verify email code |
| POST | `/forgot-password/verify/phone` | guest | verify phone code |
| POST | `/forgot-password/resend/email` | guest | resend |
| POST | `/forgot-password/resend/phone` | guest | resend |
| GET | `/reset-password` | guest | `auth/reset_password` |
| POST | `/reset-password` | guest | save new password |

Rules:

- Do not add `GET /register` or `POST /register`.
- Create member generates a temporary password, sets `must_change_password`, and sends the set-password link. Staff/employee contacts may be marked verified the same way bill-app does.
- Invalid or expired token flashes the bill-app message and returns to login.
- Keep existing login: email or 10-digit mobile, `User.verifyCredentials`, locked/deactivated blocked.

### Command 4 — Profile tab (account pieces only)

Add routes under `/dashboard`, all `middleware.auth()`:

| Method | Path | Page |
| --- | --- | --- |
| GET/PUT | `/dashboard/profile` | `dashboard/profile` |
| POST | `/dashboard/profile/validate.json` | JSON |
| POST | `/dashboard/profile/picture` | upload |
| GET/PUT | `/dashboard/profile/password` | `dashboard/profile_password` |
| GET | `/dashboard/profile/2fa` | `dashboard/profile_2fa` |
| POST | `/dashboard/profile/2fa/enroll` | enroll |
| POST | `/dashboard/profile/2fa/verify` | verify |
| POST | `/dashboard/profile/2fa/disable` | disable |
| POST | `/dashboard/profile/2fa/recovery-ack` | recovery ack |
| GET/PUT | `/dashboard/profile/tpin` | `dashboard/profile_tpin` |
| GET | `/dashboard/profile/sessions` | `dashboard/profile_sessions` |
| DELETE | `/dashboard/profile/sessions/:id` | revoke one |
| POST | `/dashboard/profile/sessions/revoke-others` | revoke others |

Profile sidebar items: Profile Details, Change Password, 2FA Setup, Transaction PIN, Active Sessions.

Do not add `/dashboard/profile/kyc`. Do not add onboarding KYC, Aadhaar, PAN, or verification queues.

If 2FA is enabled, add login challenge routes matching bill-app:

- `GET/POST /login/totp-challenge`

After password login, a user with TOTP enabled must complete the challenge before dashboard.

### Command 5 — Member manager lists and tree

Split routes into `start/routes/members.ts`, `start/routes/members_tree.ts`, `start/routes/employees.ts`. Prefix groups with `middleware.auth()`. Add `logActivity` after Command 9.

Member routes (copy bill-app paths and permission keys; omit payment and KYC routes):

| Method | Path | Permission | Page |
| --- | --- | --- | --- |
| GET | `/members` | `member.view` | redirect to `/members/tree` |
| GET | `/members/tree` | `member.view` | `members/tree` |
| GET | `/members/tree/scope.json` | `member.view` | JSON |
| GET | `/members/tree/:id/children.json` | `member.view` | JSON |
| GET | `/members/tree/:id/ancestors.json` | `member.view` | JSON |
| GET | `/members/admins` | `member.view` + staff | `members/tier` |
| POST | `/members/admins/browse` | `member.view` | same |
| GET | `/members/admins/export.csv` | `member.export` | CSV |
| GET | `/members/:tierPath` | `member.view` | `members/tier` |
| POST | `/members/:tierPath/browse` | `member.view` | same |
| GET | `/members/:tierPath/export.csv` | `member.export` | CSV |
| GET | `/members/search.json` | `member.view` | JSON |

`tierPath` matcher: `super-distributors|master-distributors|distributors|retailers`.

Employee routes:

| Method | Path | Permission | Page |
| --- | --- | --- | --- |
| GET | `/employees/create` | `employee.create` | `members/create` with `?role=` |
| GET | `/employees/:tierPath` | `employee.view` | `members/tier` |
| POST | `/employees/:tierPath/browse` | `employee.view` | same |
| GET | `/employees/:tierPath/export.csv` | `employee.export` | CSV |

`tierPath` matcher: `operation-supervisors|finance-managers|kyc-managers`.

Pages reuse bill-app `members/tier.tsx` and `members/tree.tsx` patterns: `AdminListPage`, `DataTable`, status badge, wallet column when `account.downlineView` or `account.viewMemberBalance`. Employees are read-only for mutations (`membersReadOnly`).

Do not render commission scheme, payment services, or KYC columns.

Visible copy uses role **names**: Super Distributor, Master Distributor, Distributor, Retailer, Admins, Operation Supervisor, Finance Manager, KYC Manager.

Hierarchy: a creator becomes `parent_id`. Lists are scoped to the actor’s downline the same way bill-app `UserHierarchyService` scopes them. Retailers do not see the Members menu.

### Command 6 — Member create, edit, status (signup mapping)

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/members/create?role=` | `member.create` or `member.createAdmin` or `employee.create` |
| POST | `/members/store.json` | same |
| POST | `/members/validate.json` | same |
| GET | `/members/:id/edit` | `member.view` or `member.update` or `member.reset2fa` or `member.resetTpin` |
| GET | `/members/:id/edit.json` | same |
| PUT | `/members/:id/profile` | `member.update` |
| GET/PUT | `/members/:id/parent` | `member.update` |
| GET | `/members/:id/parent-candidates.json` | `member.update` |
| GET/PUT | `/members/:id/role` | `member.changeRole` |
| GET | `/members/:id/edit/password` | `member.update` |
| POST | `/members/:id/reset-password` | `member.update` |
| POST | `/members/:id/profile-picture` | `member.update` |
| GET | `/members/:id/edit/2fa` | `member.update` |
| POST | `/members/:id/reset-2fa` | `member.reset2fa` |
| GET | `/members/:id/edit/tpin` | `member.update` |
| POST | `/members/:id/reset-tpin` | `member.resetTpin` |
| POST | `/members/:id/resend-invite` | `member.resendInvite` |
| POST | `/members/:id/lock` | `member.lock` |
| POST | `/members/:id/unlock` | `member.unlock` |
| POST | `/members/:id/deactivate` | `member.deactivate` |
| POST | `/members/:id/reactivate` | `member.deactivate` |
| GET | `/members/:id/wallet.json` | `account.downlineView` or `account.viewMemberBalance` |
| GET | `/members/:id/downline-summary.json` | `account.viewMemberDownlineSummary` |

Create page: `inertia/pages/members/create.tsx`. Fields: full name, email, 10-digit Indian mobile, role from query. Optional `canCreateAdmin` only when creating an admin and actor has `member.createAdmin`.

Do not add:

- `/members/:id/edit/kyc`
- `/members/:id/reinitiate-kyc`
- `/members/:id/edit/payment-services`
- `/members/:id/payment-services.json`
- `PUT /members/:id/commission-scheme`

Row actions: Edit, Wallet, Permissions, Downline, Downline summary, Lock, Unlock, Deactivate, Reactivate. Gate with `Guard` and the same server authorize keys.

Lock/unlock/deactivate/reactivate require a reason and write `account_status_audit_logs`. Locked and deactivated users cannot sign in.

### Command 7 — Roles and permission catalog

Match bill-app admin routes. Keep `/admin/roles` as the list URL already used by travel tests, or add `/admin/roles` as `admin.roles.index` and keep the current path.

| Method | Path | Permission | Page |
| --- | --- | --- | --- |
| GET | `/admin/roles` | `admin:role.view` | `admin/roles/index` |
| GET | `/admin/roles/:id/edit` | `admin:role.update` | `admin/roles/edit` |
| PUT | `/admin/roles/:id` | `admin:role.update` | save permission keys |
| GET | `/admin/permissions` | `admin:permission.view` | `admin/permissions/index` |
| GET | `/admin/members/:id/permissions` | `admin:permission.view` | JSON for drawer |
| PUT | `/admin/members/:id/permissions` | `admin:permission.update` | save granted + denied |
| DELETE | `/admin/members/:id/permissions` | `admin:permission.update` | restore role defaults |

Rules:

- Hide `is_hidden` / `is_system` roles unless the actor can manage RBAC (hidden system roles).
- Ordinary admin UI shows role **names**. Do not print `super_admin` or slug columns.
- Role edit uses `PermissionCheckboxGrid` inside `FormCard`.
- Permission catalog groups by resource. Catalog lists only keys registered in travel `start/permissions.ts`.
- Per-member override uses existing `permissions` and `denied_permissions` columns.
- Actor cannot grant a key they do not hold, matching bill-app role policy.
- `admin:role.create` stays in the registry. Do not add a create-role UI unless bill-app has a live create page (bill-app list/edit only).

Replace `inertia/pages/admin/roles.tsx`. Stop showing Slug.

### Command 8 — Wallet manager and account ledger

Replace the travel wallet stub with bill-app account routes. Amounts on the wire are paise.

| Method | Path | Permission | Behavior |
| --- | --- | --- | --- |
| GET | `/account` | `account.view` | `dashboard/account_ledger` My Ledger |
| GET | `/account/export` | `account.exportLedger` | CSV/XLSX/PDF as bill-app |
| GET | `/account/recent.json` | `account.view` | header wallet popup |
| POST | `/account/load` | `account.load` | credit **actor’s own** wallet, channel `admin`, type `topup` |
| POST | `/account/transfer` | `account.transfer` | actor → downline, channel `wallet` |
| POST | `/account/revert` | `account.revert` | pull from downline, type `revert` |
| POST | `/account/lock` | `account.lock` | move spendable to locked, type `lock`, channel `system` |
| POST | `/account/unlock` | `account.unlock` | locked to spendable, type `unlock`, channel `system` |
| POST | `/account/favorite` | `account.favoriteManage` | toggle favorite |
| DELETE | `/account/favorites` | `account.favoriteManage` | clear favorites |
| GET | `/member-ledgers` | `account.viewMemberLedger` | `members/member_ledger_lookup` |
| GET | `/members/:id/ledger` | `account.viewMemberLedger` | `members/member_ledger` |
| GET | `/members/:id/ledger/export` | `account.exportMemberLedger` | export |

Validators match bill-app:

- load: `amount` paise, optional `description`, `tpin` 4 digits
- transfer: `toUserId`, `amount` paise, optional `description`, `tpin`
- revert/lock/unlock: `userId`, `amount` paise, optional `description`, `tpin`

Redirects for the cutover:

- `GET /wallet` → `/account`
- `GET /wallet/recent.json` → `/account/recent.json`
- `GET /admin/wallet-load` → `/account` (load is own-wallet, not email credit of another member)

Extend `WalletLedgerService` with transfer, revert, lock, unlock. Keep debit/refund for travel checkout unchanged. Idempotency: a retried load/transfer with the same key must not double-credit.

UI: My Ledger uses balance cards, filters when `account.filterType`, lock entries when `account.viewLockEntries`, load modal when `account.load`, transfer from wallet modal. Display rupees with `formatWalletAmount`. Never float-math ledger totals.

TPIN: wallet mutations call the same `assertUserTpin` rule as bill-app. If the actor has no TPIN, reject and send them to `/dashboard/profile/tpin`.

Downline checks: transfer/revert/lock/unlock only on members the actor may manage.

### Command 9 — Audit tab

| Method | Path | Permission | Page |
| --- | --- | --- | --- |
| GET | `/audit/activity-logs` | `audit:activityLog.view` | `audit/activity_logs/index` |
| GET | `/audit/account-status-history` | `audit:accountStatus.view` | `audit/account_status_history/index` |
| GET | `/audit/flight-api-logs` | `audit:flightApiLog.view` | keep current flight API log page |

Redirect `GET /admin/flight-api-logs` → `/audit/flight-api-logs`.

Add `middleware.logActivity()` to authenticated dashboard, members, employees, account, admin, and audit groups. Log page visits and the bill-app account/member actions that travel now implements: login, member create, lock, unlock, deactivate, wallet load/transfer/revert/lock/unlock, role permission update, user permission override.

Activity log page: period filter, actor, action, paginated table. Bound the list. Do not dump unbounded rows.

Account status history: member search + timeline of lock/unlock/deactivate/reactivate with actor and reason.

Flight API logs stay redacted. Secrets never appear.

Do not add notification logs, KYC decision logs, BBPS/payout/bridge/gateway audit pages, or active channel log.

Audit nav permissions for travel:

```ts
export const AUDIT_MENU_VIEW_PERMISSIONS = [
  'audit:activityLog.view',
  'audit:accountStatus.view',
  'audit:flightApiLog.view',
] as const
```

### Command 10 — Administration nav and settings page

| Method | Path | Permission | Page |
| --- | --- | --- | --- |
| GET | `/admin/system-settings` | `admin:systemSettings.view` | `admin/system_settings/edit` |
| PUT | `/admin/system-settings` | `admin:systemSettings.update` | save travel general settings |

Redirect `GET /admin/settings` → `/admin/system-settings`.

Settings page layout: bill-app `SystemSettingsPage` + settings sidebar + `profile-card` sections.

Settings sidebar items for travel only:

1. General
2. Launch readiness (read-only card on General, or its own settings subpage)

General content cards:

- Launch readiness: Ready / Not ready, host, credentials present or missing, production blocked, vendor questions open. Never print `AERONFLY_CLIENT_SECRET` or client secret values.
- AeronFly supplier: configured or not, base URL host only, client id set/missing.
- Minimum account balance in rupees in the form, stored as paise, if travel adopts the bill-app spendable floor. If added, wallet debit and transfer must honor it.

Do not add Payment services, Service manager, Bridge consumer, Payout settings, AeronPay, CC Bill 3, BBPS relay, or Database backups unless a later product lock asks for backups.

`PUT` requires `admin:systemSettings.update`. View-only roles see the cards and no save button.

Admin nav items:

```ts
{ key: 'roles', href: '/admin/roles', permission: 'admin:role.view' }
{ key: 'permissions', href: '/admin/permissions', permission: 'admin:permission.view' }
{ key: 'system-settings', href: '/admin/system-settings', permission: 'admin:systemSettings.view' }
```

### Command 11 — Middleware, kernel, deploy grants

1. Register named middleware: `logActivity`. Add `ensureOnboarding` only for the travel subset: must-change-password users go to set-password or profile password; do not block on KYC.
2. Split `start/routes.ts` into domain files without changing existing flight/hotel/bus/transfer/insurance URLs.
3. If any new permission key is required, add it to `start/permissions.ts`, `initial_roles.ts`, and append-only `permission_role_grants.ts`. This pass should not need new shared keys.
4. Existing DBs: `node ace deploy:sync --force`. Do not run `db:seed` on staging/production.
5. Update tests that currently assert `/admin/settings`, `/admin/roles` page name `admin/roles`, `/wallet`, `/admin/wallet-load`, `/admin/flight-api-logs`.

### Command 12 — Port UI pages

Create these Inertia pages (bill-app names):

- `members/tree.tsx`, `members/tier.tsx`, `members/create.tsx`, `members/edit.tsx`
- `members/member_ledger.tsx`, `members/member_ledger_lookup.tsx`
- `dashboard/account_ledger.tsx`
- `dashboard/profile.tsx`, `profile_password.tsx`, `profile_2fa.tsx`, `profile_tpin.tsx`, `profile_sessions.tsx`
- `admin/roles/index.tsx`, `admin/roles/edit.tsx`, `admin/permissions/index.tsx`
- `admin/system_settings/edit.tsx`
- `audit/activity_logs/index.tsx`, `audit/account_status_history/index.tsx`
- `auth/account_set_password.tsx`, forgot/reset password pages

Keep `admin/flight_api_logs.tsx` and restyle it with `AdminListPage`.

Every dashboard page uses the shell + content card. No Tailwind `Button`/`Input` on these admin surfaces.

---

## 3. Out of scope

Do not build these in this pass:

- Public `/register` or open self-signup
- BBPS, CC Bill, CC Bill 2, CC Bill 3, FASTag, payout, QR, POS, payment gateways, Payment Bridge
- Payment catalog, commission schemes, retailer payment-services drawer
- KYC onboarding, KYC profile tab, KYC decision log, KYC/QR/POS/payout verification queues
- AeronPay settings, AeronPay client reuse, CC Bill provider rows
- Bill-app notification delivery logs
- OTP login and known-location login (bill-app extras; not required to open members/audit/settings)
- Location enforcement gate
- Database backups UI
- Platform financial / commission / settlement / service reports
- Changing travel debit rules, checkout, reconcile, cancel, or AeronFly hosts
- Live AeronFly calls from tests or from settings “test connection” buttons
- Exposing hidden role names in flash messages, tables, or nav
- Copying bill-app payment permission keys into travel `start/permissions.ts`

Hotel, bus, transfer, and insurance booking UIs stay as they are. This pass only places them in the grouped Services/Reports menus.

---

## 4. QA checklist

A separate tester runs this list. The builder does not sign off.

### Auth and signup mapping

- [ ] Guest `GET /register` is 404
- [ ] Login with email and with 10-digit mobile still works
- [ ] Locked and deactivated users cannot sign in
- [ ] Admin/distributor creates a retailer from `/members/create?role=retailer`
- [ ] New member receives set-password; `/account/set-password/:token` sets the password
- [ ] Expired token cannot set a password
- [ ] Forgot-password can reset a known account
- [ ] Signed-in user visiting `/login` goes to `/dashboard`

### Shell and copy

- [ ] Left panel shows grouped menus with sub-menus: Services, Reports, Account, Members, Employees, Audit, Administration
- [ ] Members sub-menu shows tree + visible tiers; staff also see Admins
- [ ] Retailer does not see Members
- [ ] Pages render inside a `profile-card` / `AdminListPage` content card
- [ ] No UI string contains `super_admin`, `Super Admin`, or raw role slugs
- [ ] User menu opens My Profile
- [ ] Mobile menu opens and closes the sidebar

### Members and employees

- [ ] `/members` redirects to `/members/tree`
- [ ] Tier lists paginate and search
- [ ] CSV export requires `member.export`
- [ ] Distributor cannot open a tier above their visibility
- [ ] Employee lists open at `/employees/operation-supervisors` and siblings
- [ ] Employee viewer cannot mutate member rows
- [ ] Lock writes status history and blocks login
- [ ] Unlock restores login
- [ ] Wallet modal shows paise-backed rupee balances
- [ ] Locked/spendable breakdown requires `account.viewMemberBalance`
- [ ] Permissions drawer saves grant/deny and restore defaults
- [ ] Payment services, commission, and KYC actions are absent

### Wallet

- [ ] `/account` shows own ledger; amounts display as rupees; DB rows stay paise
- [ ] `POST /account/load` credits the actor, channel `admin`
- [ ] Transfer requires `account.transfer`, downline target, TPIN, paise amount
- [ ] Revert / lock / unlock require the matching `account.*` key and TPIN
- [ ] Retailer `POST /account/load` is 403
- [ ] Retry of the same idempotent load does not double-credit
- [ ] Flight checkout still debits channel `travel`
- [ ] `/wallet` redirects to `/account`

### Profile

- [ ] Profile, password, 2FA, TPIN, sessions pages open from the profile sidebar
- [ ] Password change works
- [ ] Sessions lists current device and can revoke another session
- [ ] KYC tab is absent
- [ ] 2FA-enabled login stops at TOTP challenge

### Roles, settings, audit

- [ ] `/admin/roles` lists roles for `admin:role.view`; retailer gets 403
- [ ] Role edit saves permission keys
- [ ] `/admin/permissions` shows the travel catalog only
- [ ] Settings shows launch readiness in content cards and never prints secrets
- [ ] Settings has no payment-service or AeronPay cards
- [ ] `/admin/settings` redirects to `/admin/system-settings`
- [ ] Activity logs require `audit:activityLog.view`
- [ ] Account status history requires `audit:accountStatus.view`
- [ ] Flight API logs remain available and redacted
- [ ] No BBPS/payout/bridge audit URLs exist

### Runtime and safety

- [ ] Missing page renders 404
- [ ] Signed-in user without permission gets 403
- [ ] Unhandled failure renders 500
- [ ] Tests, typecheck, lint, `css:audit`, and production build pass
- [ ] Tests do not call live AeronFly
- [ ] A retailer cannot read another member’s profile, ledger, or API log payloads

### Suggested automated tests

- `tests/functional/members.spec.ts`
- `tests/functional/account.spec.ts`
- `tests/functional/profile.spec.ts`
- `tests/functional/roles_admin.spec.ts`
- `tests/functional/audit.spec.ts`
- Update `tests/functional/wallet.spec.ts`, `settings.spec.ts`, `permissions.spec.ts`, `flights.spec.ts`

---

## 5. Business rules to log under `docs/`

After implementation, write or update these files with the safe-change rule template (invariant, happy path, failure shape, recovery, ops visibility, do-not, code anchors, tests, changed date).

| File | Rules to record |
| --- | --- |
| `docs/auth/business-logic/session-and-roles.md` | Invite set-password is the only signup. No public register. TOTP challenge when 2FA is on. Hidden roles stay hidden in UI |
| `docs/auth/business-logic/profile-and-sessions.md` | Profile, password, 2FA, TPIN, sessions. KYC tab omitted. TPIN required for wallet mutations |
| `docs/members/business-logic/hierarchy-and-create.md` | parent_id, visible tiers, create/invite, staff vs employee create, no payment-services or KYC on member edit |
| `docs/members/business-logic/account-status.md` | lock/unlock/deactivate/reactivate, login block, status history row, reason required |
| `docs/wallet/business-logic/account-manager.md` | `/account` load/transfer/revert/lock/unlock, paise, TPIN, channels `admin`/`wallet`/`system`, travel debit stays `travel`, own-wallet load |
| `docs/wallet/debit-rules.md` | Point admin load at `/account/load`. Keep travel debit/refund rules unchanged |
| `docs/admin/business-logic/roles-and-permissions.md` | Role list/edit, catalog, per-member override, restore defaults, no slug copy |
| `docs/admin/business-logic/system-settings.md` | Travel settings cards, launch readiness, no payment toggles, secrets never rendered |
| `docs/audit/business-logic/activity-and-status.md` | Activity log writes, account status history, flight API logs under Audit |
| `docs/operations/business-logic/launch-readiness.md` | Settings URL is `/admin/system-settings` |
| `docs/README.md` | Link the new business-logic files |

Use this template in each new rule:

```markdown
### Rule: <short name>
- **Invariant:** …
- **Happy path:** …
- **Failure / stuck shape:** …
- **Recovery:** …
- **Ops visibility:** …
- **Do not:** …
- **Code anchors:** …
- **Tests:** …
- **Changed:** YYYY-MM-DD — why
```

---

## Command list summary

1. Add account/member/audit schema (`parent_id`, invite tokens, TPIN/2FA, activity logs, status history, sessions).
2. Rebuild the bill-app dashboard shell with grouped sub-menus and `profile-card` content cards.
3. Add invite set-password and forgot-password. Do not add public signup.
4. Add profile, password, 2FA, TPIN, and sessions. Skip KYC.
5. Add member tree, tier lists, admins, and employee lists.
6. Add member create/edit/status/wallet modal. This is signup.
7. Add role edit, permission catalog, and per-member overrides.
8. Replace `/wallet` and `/admin/wallet-load` with bill-app `/account` load/transfer/revert/lock/unlock in paise.
9. Add Audit activity logs and account status history. Keep flight API logs.
10. Replace `/admin/settings` with `/admin/system-settings` content cards and launch readiness only.
11. Wire middleware, redirects, and deploy-sync grants.
12. Port the Inertia pages and restyle remaining travel admin pages.

Done only after QA reports the checklist.
