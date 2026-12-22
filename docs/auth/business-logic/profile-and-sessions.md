# Profile and sessions

Profile, password, 2FA, TPIN, and sessions are also documented in [Profile, password, 2FA, TPIN, and sessions](./profile-and-2fa.md).

### Rule: profile surfaces
- **Invariant:** Signed-in users can open profile, password, 2FA, TPIN, and sessions. There is no KYC tab.
- **Happy path:** User menu opens My Profile. Sessions lists the current device and can revoke another session.
- **Failure / stuck shape:** Must-change-password users are sent to `/dashboard/profile/password`.
- **Recovery:** Set a password, then continue.
- **Ops visibility:** Session revoke writes activity where the profile controllers log it.
- **Do not:** Add `/dashboard/profile/kyc`.
- **Code anchors:** `app/controllers/dashboard/profile_controller.ts`, `ensure_onboarding_middleware.ts`
- **Tests:** `tests/functional/account_auth.spec.ts`
- **Changed:** 2026-12-21 — profile rules for admin parity

### Rule: TPIN for wallet mutations
- **Invariant:** Wallet mutations require a TPIN.
- **Happy path:** Actor with TPIN completes load or transfer.
- **Failure / stuck shape:** Missing TPIN redirects to `/dashboard/profile/tpin`.
- **Recovery:** Set the TPIN and retry.
- **Ops visibility:** Mutation errors flash on `/account`.
- **Do not:** Skip TPIN for admin load.
- **Code anchors:** `app/helpers/auth/verify_user_tpin.ts`
- **Tests:** `tests/functional/account.spec.ts`
- **Changed:** 2026-12-21 — TPIN gate
