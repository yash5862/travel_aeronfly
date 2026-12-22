# Account wallet manager

### Rule: own-wallet load, transfer, revert, lock, unlock
- **Invariant:** Amounts on the wire and in the ledger are integer paise. `POST /account/load` credits the actor’s own wallet only, channel `admin`, type `topup`. Transfer uses channel `wallet`. Revert uses type `revert` and channel `wallet`. Lock and unlock use channel `system`. Travel checkout debit stays channel `travel`.
- **Happy path:** Actor with TPIN loads, transfers to a downline member, reverts, locks, or unlocks. `/account` shows the ledger in rupees.
- **Failure / stuck shape:** Missing TPIN sends the actor to `/dashboard/profile/tpin`. Wrong TPIN, insufficient spendable, or a non-downline target fails without a silent credit. Retailer `POST /account/load` is 403.
- **Recovery:** Set TPIN, retry with a new amount, or use a permitted actor. A retried load or transfer with the same idempotency key returns the existing row and does not double-credit.
- **Ops visibility:** Ledger rows and activity logs record load/transfer/revert/lock/unlock.
- **Do not:** Credit another member from `/account/load`. Do not float-math ledger totals. Do not change travel debit/refund channel.
- **Code anchors:** `app/controllers/account/account_controller.ts`, `app/services/wallet/wallet_ledger_service.ts`, `start/routes/account.ts`
- **Tests:** `tests/functional/account.spec.ts`, `tests/functional/wallet.spec.ts`
- **Changed:** 2026-12-21 — bill-app account routes replace `/wallet` and `/admin/wallet-load`

### Rule: minimum account balance spendable floor
- **Invariant:** When `minimum_account_balance_paise` is stored in system settings, travel debit, transfer, and revert cannot leave spendable balance below that floor. Locked balance does not count toward the floor. Amounts stay integer paise.
- **Happy path:** Admin saves a rupee minimum on `/admin/system-settings`. A later debit or transfer succeeds only when remaining spendable is at least the stored paise floor.
- **Failure / stuck shape:** The wallet service throws `BELOW_MINIMUM_BALANCE` and writes no ledger row.
- **Recovery:** Lower the setting, add balance, or retry with a smaller amount.
- **Ops visibility:** Settings show the minimum in rupees. Ledger rows appear only after a successful debit or transfer.
- **Do not:** Ask operators to type paise. Do not apply the floor to lock/unlock, which move spendable into locked without reducing total balance.
- **Code anchors:** `app/helpers/wallet/minimum_account_balance.ts`, `app/services/wallet/wallet_ledger_service.ts`, `app/controllers/admin/system_settings_controller.ts`
- **Tests:** `tests/unit/wallet_ledger.spec.ts`, `tests/functional/account.spec.ts`
- **Changed:** 2026-12-21 — debit and transfer honor the stored spendable floor
