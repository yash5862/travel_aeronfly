# Activity logs and account status history

### Rule: activity writes and audit pages
- **Invariant:** Authenticated groups use `logActivity` for GET page visits. Login, member create, lock, unlock, deactivate, wallet load/transfer/revert/lock/unlock, role permission update, and user permission override write activity rows. Activity logs and flight API logs are paginated.
- **Happy path:** Admin opens `/audit/activity-logs` and `/audit/account-status-history`. Flight API logs live at `/audit/flight-api-logs`.
- **Failure / stuck shape:** Retailer is forbidden. Unbounded dumps are not returned.
- **Recovery:** Filter by period, actor, or action. Search a member for status history.
- **Ops visibility:** Status history shows actor and reason. Flight API logs stay redacted.
- **Do not:** Add BBPS, payout, bridge, or KYC audit pages. Do not print supplier secrets.
- **Code anchors:** `app/middleware/log_activity_middleware.ts`, `app/controllers/audit/*`, `start/routes/audit.ts`
- **Tests:** `tests/functional/audit.spec.ts`, `tests/functional/flights.spec.ts`
- **Changed:** 2026-12-21 — paginate flight API logs
