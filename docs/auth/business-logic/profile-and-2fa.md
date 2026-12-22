# Profile, password, 2FA, TPIN, and sessions

- Signed-in users can open `/dashboard/profile` without a staff permission.
- Profile covers details, password, 2FA, Transaction PIN, and active sessions.
- There is no KYC profile tab.
- Password change requires the current password. Other sessions can be revoked in the same submit.
- TOTP uses the same persona package as bill-app. Recovery codes are shown once after enable.
- Transaction PIN is 4 digits. First setup does not require the current PIN.
- Wallet mutations require a TPIN. If the actor has no TPIN, load/transfer/revert/lock/unlock send them to `/dashboard/profile/tpin`.
- Active sessions can be listed and revoked. The current device stays signed in.
- Role copy on the profile uses the role display name, never the slug.

### Rule: TPIN before wallet mutations
- **Invariant:** Load, transfer, revert, lock, and unlock call `assertUserTpin`.
- **Happy path:** Actor with a TPIN submits a 4-digit PIN and the mutation runs.
- **Failure / stuck shape:** Missing TPIN redirects to `/dashboard/profile/tpin`. Wrong TPIN fails the mutation.
- **Recovery:** Set or correct the TPIN, then retry.
- **Ops visibility:** Failed mutations flash an error. Successful mutations write ledger and activity rows.
- **Do not:** Skip TPIN for admin load.
- **Code anchors:** `app/helpers/auth/verify_user_tpin.ts`, `AccountController`
- **Tests:** `tests/functional/account.spec.ts`
- **Changed:** 2026-12-21 — TPIN required for wallet mutations
