# Session auth and roles

## Login

- Sign-in accepts an email or a 10-digit Indian mobile, same as bill-app.
- Password check uses `User.verifyCredentials`. Controllers do not call `hash.verify` directly.
- Invalid credentials flash `Invalid email, mobile, or password.` and stay on login.
- Locked and deactivated accounts cannot sign in.
- A signed-in user visiting `/login` is sent to `/dashboard`.
- Dashboard, bookings, search, wallet, reports, roles, settings, and profile require a session.
- There is no public `/register`. Invitees set a password at `/account/set-password/:token`. Signup is member create plus that invite link.
- Forgot password uses email and mobile codes. See [Invite set-password and forgot-password](./invite-and-password-reset.md).
- Profile, 2FA, TPIN, and sessions are documented in [Profile, password, 2FA, TPIN, and sessions](./profile-and-2fa.md).
- When 2FA is enabled, password login stops at `/login/totp-challenge`.
- Hidden system roles stay hidden in UI copy. Ordinary pages show role names, never slugs.
- Local core seed includes the CTO login. A signed-in CTO may see their own role name `CTO`. Hidden role names stay out of ordinary UI.

### Rule: invite is the only signup
- **Invariant:** New accounts are created from Members or Employees. The invitee sets a password at `/account/set-password/:token`.
- **Happy path:** Staff creates a member. The set-password link activates the account.
- **Failure / stuck shape:** Guest `/register` is 404. Expired tokens cannot set a password.
- **Recovery:** Resend invite or issue an admin password reset.
- **Ops visibility:** Create writes an activity log and an activation token row.
- **Do not:** Add public self-signup. Do not expose hidden role names in flash messages, tables, or nav. Do not print the slug `cto`.
- **Code anchors:** `MembersController.store`, `AccountPasswordSetupsController`
- **Tests:** `tests/functional/account_auth.spec.ts`, `tests/functional/members.spec.ts`
- **Changed:** 2026-12-21 — signup mapping and hidden-role copy. Local core seed includes the CTO login.

## Roles

Role slugs, hierarchy, role types, and hidden system roles match bill-app:

| Slug | Type | Hidden |
| --- | --- | --- |
| `super_admin` | staff | yes |
| `cto` | staff | yes |
| `admin` | staff | no |
| `operation_supervisor` | employee | no |
| `finance_manager` | employee | no |
| `kyc_manager` | employee | no |
| `super_distributor` | member | no |
| `master_distributor` | member | no |
| `distributor` | member | no |
| `retailer` | member | no |

## Permissions

- Shared keys keep the bill-app names: `account.*`, `member.*`, `employee.*`, `admin:role.*`, `admin:permission.*`, `admin:systemSettings.*`, `audit:activityLog.view`.
- Flight keys are `service.flight`, `report.flight.view`, `report.flight.export`, and `audit:flightApiLog.view`.
- `super_admin` gets every key except `member.delete`.
- `cto` gets every active key.
- Retailer Use key `service.flight` is granted on fresh install only. Deploy sync must not re-grant it.

## Runtime errors

- Missing pages render the 404 page.
- A signed-in user without the required permission gets 403.
- Unhandled failures render the 500 page and are logged.
