import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import { permissions, type PermissionKey } from '#start/permissions'
import ActivityLogService from '#services/activity/activity_log_service'
import { ActivityActions } from '#constants/activity/activity_actions'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { userPermissionsValidator } from '#validators/members/admin_user'

export default class UserPermissionsController {
  private hierarchy = new UserHierarchyService()

  async show({ params, response, auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    const user = await User.findOrFail(params.id)
    if (!(await this.hierarchy.canAccessMember(actor, user.id))) {
      return response.forbidden({ message: 'Access denied' })
    }

    const roles = await user.getRoles()
    const rolePerms = roles.flatMap((role) => {
      const raw = role.permissions
      if (typeof raw === 'string') {
        try {
          return JSON.parse(raw) as string[]
        } catch {
          return []
        }
      }
      return (raw as string[]) ?? []
    })

    return response.json({
      rolePermissions: [...new Set(rolePerms)],
      grantedPermissions: user.permissions ?? [],
      deniedPermissions: user.deniedPermissions ?? [],
      permissionCatalog: permissions
        .all()
        .filter((entry) => !entry.inactive)
        .map((entry) => ({ key: entry.key, description: entry.description })),
      roleName: roles[0]?.name ?? null,
    })
  }

  async update({ params, request, response, session, auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    const user = await User.findOrFail(params.id)
    if (!(await this.hierarchy.canAccessMember(actor, user.id))) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const payload = await request.validateUsing(userPermissionsValidator)
    const granted = permissions.filterKeys(payload.granted ?? [])
    const denied = permissions.filterKeys(payload.denied ?? [])
    const actorAccess = await permissions.createAccessFor(actor)
    const canManageRbac = await this.hierarchy.canManageRbac(actor)

    if (!canManageRbac && granted.some((key) => !actorAccess.allows(key as PermissionKey))) {
      session.flash('error', 'You cannot grant a permission you do not hold.')
      return response.redirect().back()
    }

    await user.syncPermissions(granted)
    await user.syncDeniedPermissions(denied)

    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.userPermissionOverride,
      description: `Updated permission overrides for ${user.email}`,
      meta: { targetUserId: user.id, granted, denied },
      request,
    })

    session.flash('success', 'User permissions updated.')
    return response.redirect().back()
  }

  async restore({ params, response, session, auth, request }: HttpContext) {
    const actor = auth.getUserOrFail()
    const user = await User.findOrFail(params.id)
    if (!(await this.hierarchy.canAccessMember(actor, user.id))) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    await user.restoreToRoleDefaults()
    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.userPermissionOverride,
      description: `Restored permissions to role defaults for ${user.email}`,
      meta: { targetUserId: user.id },
      request,
    })

    session.flash('success', 'Permissions restored to role defaults.')
    return response.redirect().back()
  }
}
