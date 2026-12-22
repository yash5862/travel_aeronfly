import type Role from '#models/role'
import { type permissions, type PermissionKey } from '#start/permissions'
import { STAFF_ADMIN_SLUG } from '#constants/members/staff_tiers'

type PermissionAccess = Awaited<ReturnType<typeof permissions.createAccessFor>>

export function createPermissionForRole(role: Role): PermissionKey | null {
  if (role.slug === STAFF_ADMIN_SLUG && role.roleType === 'staff') {
    return 'member.createAdmin'
  }

  if (role.roleType === 'employee') {
    return 'employee.create'
  }

  if (role.roleType === 'member') {
    return 'member.create'
  }

  return null
}

export function canCreateRoleWithAccess(role: Role, access: PermissionAccess): boolean {
  const permission = createPermissionForRole(role)
  return permission !== null && access.allows(permission)
}
