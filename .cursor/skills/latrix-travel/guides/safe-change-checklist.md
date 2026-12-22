# Safe change checklist (Latrix Travel)

Use this before coding wallet, ticket status, permissions, or schema changes.

## Non-negotiables

1. Heal paths must heal. A timeout stays awaiting until reconcile proves the ticket result.
2. No silent money failure. A debit without a proven ticket stays visible to staff.
3. Log the business rule in `docs/` when you invent or change one.
4. Permission changes update `start/permissions.ts`, `initial_roles.ts`, and additive grants.

## Tests required

- Unit tests for the rule helper
- DB tests for the row that records the rule
- Functional tests for the HTTP path, including auth and permission denial
- Runtime error tests for 403, 404, and unhandled failures
