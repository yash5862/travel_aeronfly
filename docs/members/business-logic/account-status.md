# Account status

### Rule: lock, unlock, deactivate, reactivate
- **Invariant:** Status changes require a reason of 10–500 characters and write `account_status_audit_logs`. Locked and deactivated users cannot sign in. Lock and deactivate revoke sessions.
- **Happy path:** Admin locks from the member list or edit page with a reason of at least 10 characters. History shows actor and reason. Unlock restores login.
- **Failure / stuck shape:** Missing reason fails validation. Actor cannot change their own status. Hidden system accounts cannot be changed.
- **Recovery:** Unlock or reactivate with a reason.
- **Ops visibility:** `/audit/account-status-history` timeline. Activity log records the action.
- **Do not:** Change status without writing history. Do not leave a locked user signed in.
- **Code anchors:** `app/services/members/account_status_service.ts`, `MembersController.lock`
- **Tests:** `tests/functional/members.spec.ts`, `tests/functional/audit.spec.ts`
- **Changed:** 2026-12-21 — status success flashes use locked, unlocked, deactivated, and reactivated
