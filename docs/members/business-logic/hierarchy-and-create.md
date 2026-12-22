# Hierarchy and member create

Signup in Latrix Travel is member create plus the invite set-password link. There is no public `/register`.

### Rule: parent_id and visible tiers
- **Invariant:** A created member’s `parent_id` is the actor. Lists are scoped the same way as bill-app `UserHierarchyService`: staff and employees see the network; distributors see their downline; retailers do not see the Members menu.
- **Happy path:** Admin opens `/members/tree` or a tier list. Distributor opens retailer and lower lists they can see.
- **Failure / stuck shape:** A distributor opening `/members/super-distributors` is sent to `/forbidden`.
- **Recovery:** Use a higher actor or open a visible tier.
- **Ops visibility:** Tier pages and tree JSON show role names, never slugs.
- **Do not:** Copy payment-services, commission, or KYC columns onto member lists or edit.
- **Code anchors:** `app/services/members/user_hierarchy_service.ts`, `app/controllers/members/members_controller.ts`, `start/routes/members.ts`
- **Tests:** `tests/functional/members.spec.ts`
- **Changed:** 2026-12-21 — list row actions, wallet modal, permission drawer, and expandable tree

### Rule: create issues invite token
- **Invariant:** `POST /members/store.json` creates the user with a temporary password, `must_change_password`, and an activation token for `/account/set-password/:token`.
- **Happy path:** Admin creates a retailer. Response includes `setupPath`. The invitee sets a password on that path.
- **Failure / stuck shape:** Duplicate email or mobile returns 422. Actor without create permission is forbidden.
- **Recovery:** Resend invite while `must_change_password` is still true.
- **Ops visibility:** Activity log records member create. Setup path is flashed when mail is not configured.
- **Do not:** Add `/register`. Do not add KYC or payment-services tabs on member edit.
- **Code anchors:** `MembersController.store`, `AccountPasswordSetupService.issue`
- **Tests:** `tests/functional/members.spec.ts`
- **Changed:** 2026-12-21 — signup mapped to member create and invite

### Rule: employees reuse member pages
- **Invariant:** `/employees/:tierPath` renders `members/tier` with `membersReadOnly`. Employee viewers cannot lock, edit, or move wallets.
- **Happy path:** Admin opens `/employees/operation-supervisors`.
- **Failure / stuck shape:** Employee POST lock is forbidden.
- **Recovery:** A staff actor performs the mutation.
- **Ops visibility:** Employee lists use role names: Operation Supervisor, Finance Manager, KYC Manager.
- **Do not:** Give employees wallet transfer/revert/lock/unlock.
- **Code anchors:** `app/controllers/employees/employees_controller.ts`, `start/routes/employees.ts`
- **Tests:** `tests/functional/members.spec.ts`
- **Changed:** 2026-12-21 — employee lists
