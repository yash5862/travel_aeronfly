# Roles and permissions

### Rule: role list, edit, catalog, overrides
- **Invariant:** Admin UI shows role names. Hidden and system roles stay hidden for every actor, including RBAC managers. Actor cannot grant a key they do not hold unless they can manage RBAC. Per-member overrides use `permissions` and `denied_permissions`. Restore defaults clears both.
- **Happy path:** Admin opens `/admin/roles`, edits a member role, opens `/admin/permissions`, and saves overrides on a member.
- **Failure / stuck shape:** Retailer is forbidden. Granting a key the actor lacks flashes an error and does not save.
- **Recovery:** Use an actor who holds the key, or restore role defaults.
- **Ops visibility:** Activity log records role updates and user permission overrides.
- **Do not:** Print `super_admin`, hidden role names, or slug columns in UI copy. Do not add a create-role UI in this pass.
- **Signed-in CTO:** The roles list still hides CTO. A signed-in CTO may see their own role name `CTO` on profile or the user menu. Never show the slug.
- **Code anchors:** `app/controllers/admin/roles_controller.ts`, `app/controllers/admin/user_permissions_controller.ts`
- **Tests:** `tests/functional/roles_admin.spec.ts`, `tests/functional/permissions.spec.ts`
- **Changed:** 2026-12-21 — hide system role names from every admin UI session. Signed-in CTO own-name display is allowed.
