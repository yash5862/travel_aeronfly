import type { HttpContext } from '@adonisjs/core/http'
import Role from '#models/role'
import RolePolicy from '#policies/role_policy'
import { permissions, type PermissionKey } from '#start/permissions'
import { permissionDomain } from '#helpers/system/permission_domain'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import ActivityLogService from '#services/activity/activity_log_service'
import { ActivityActions } from '#constants/activity/activity_actions'
import { updateRolePermissionsValidator } from '#validators/members/admin_user'

function serializeAdminRole(role: Role) {
  const raw = Array.isArray(role.permissions)
    ? role.permissions
    : typeof role.permissions === 'string'
      ? (JSON.parse(role.permissions) as string[])
      : []

  return {
    id: role.id,
    name: role.name,
    hierarchyLevel: role.hierarchyLevel,
    roleType: role.roleType,
    isProtected: role.isSystem || role.isHidden,
    permissions: permissions.filterKeys(raw),
  }
}

export default class AdminRolesController {
  private hierarchy = new UserHierarchyService()

  async index({ inertia, auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)

    const roles = await Role.query()
      .whereIn('role_type', ['member', 'staff', 'employee'])
      .where('is_hidden', false)
      .where('is_system', false)
      .orderBy('hierarchy_level', 'asc')
    const permissionCatalog = permissions
      .all()
      .filter((entry) => !entry.inactive)
      .map((entry) => ({ key: entry.key, description: entry.description }))

    const canEditById: Record<number, boolean> = {}
    for (const role of roles) {
      canEditById[role.id] = await this.hierarchy.canManageRole(actor, role, actorLevel)
    }

    const serialized = roles.map(serializeAdminRole)
    const memberRoles = serialized.filter((role) => role.roleType === 'member')
    const staffRoles = serialized.filter(
      (role) => role.roleType === 'staff' || role.roleType === 'employee'
    )

    return inertia.render('admin/roles/index', {
      roleGroups: [
        { key: 'member', label: 'Member roles', roles: memberRoles },
        { key: 'staff', label: 'Staff roles', roles: staffRoles },
      ],
      permissionCatalog,
      canEditById,
    })
  }

  async permissionCatalog({ inertia }: HttpContext) {
    const catalog = permissions
      .all()
      .filter((entry) => !entry.inactive)
      .map((entry) => ({ key: entry.key, description: entry.description }))

    const roles = await Role.query()
      .whereIn('role_type', ['member', 'staff', 'employee'])
      .where('is_hidden', false)
      .where('is_system', false)
      .orderBy('hierarchy_level', 'asc')

    const rolePermissions = roles.map((role) => {
      const raw = Array.isArray(role.permissions) ? role.permissions : []
      return {
        id: role.id,
        name: role.name,
        permissions: permissions.filterKeys(raw),
      }
    })

    const grouped: Record<string, Array<{ key: string; description: string; roles: string[] }>> = {}
    for (const entry of catalog) {
      const resource = permissionDomain(entry.key)
      if (!grouped[resource]) grouped[resource] = []
      grouped[resource].push({
        key: entry.key,
        description: entry.description,
        roles: rolePermissions
          .filter((role) => role.permissions.includes(entry.key as PermissionKey))
          .map((role) => role.name),
      })
    }

    return inertia.render('admin/permissions/index', {
      grouped,
      roles: rolePermissions.map((role) => ({ id: role.id, name: role.name })),
    })
  }

  async edit({ bouncer, inertia, params, response }: HttpContext) {
    const role = await Role.findOrFail(params.id)
    if (role.isHidden || role.isSystem) {
      return response.redirect().toPath('/forbidden')
    }
    await bouncer.with(RolePolicy).authorize('update', role)

    return inertia.render('admin/roles/edit', {
      role: serializeAdminRole(role),
      permissionCatalog: permissions
        .all()
        .filter((entry) => !entry.inactive)
        .map((entry) => ({ key: entry.key, description: entry.description })),
    })
  }

  async update({ bouncer, request, response, session, params, auth }: HttpContext) {
    const role = await Role.findOrFail(params.id)
    await bouncer.with(RolePolicy).authorize('update', role)

    if (role.isProtected) {
      session.flash('error', 'This role cannot be modified.')
      return response.redirect().back()
    }

    const actor = auth.getUserOrFail()
    const payload = await request.validateUsing(updateRolePermissionsValidator)
    const filtered = permissions.filterKeys(payload.permissions)
    const actorAccess = await permissions.createAccessFor(actor)
    const canManageRbac = await this.hierarchy.canManageRbac(actor)
    const allowed = canManageRbac
      ? filtered
      : filtered.filter((key) => actorAccess.allows(key as PermissionKey))

    if (!canManageRbac && allowed.length !== filtered.length) {
      session.flash('error', 'You cannot grant a permission you do not hold.')
      return response.redirect().back()
    }

    await role.syncPermissions(allowed)
    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.roleUpdate,
      description: `Updated permissions for role ${role.name}`,
      meta: { roleId: role.id },
      request,
    })

    session.flash('success', 'Role permissions updated.')
    return response.redirect().toPath('/admin/roles')
  }
}
