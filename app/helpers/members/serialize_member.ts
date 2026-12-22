import type User from '#models/user'
import type Role from '#models/role'
import { AccountStatus } from '#values/account_status'

export function primaryVisibleRole(user: User): Role | null {
  const roles = (user.roles ?? []).filter((role) => !role.isHidden)
  if (roles.length === 0) {
    return null
  }
  return roles.reduce((best, role) => (role.hierarchyLevel < best.hierarchyLevel ? role : best))
}

export function memberStatusLabel(user: User): string {
  if (user.accountStatus === AccountStatus.deactivated) {
    return 'Deactivated'
  }
  if (user.accountStatus === AccountStatus.locked) {
    return 'Locked'
  }
  if (user.mustChangePassword) {
    return 'Pending'
  }
  return 'Active'
}

export function serializeMemberRow(
  user: User,
  extras: {
    childCount?: number
    walletBalance?: number | null
    parentName?: string | null
  } = {}
) {
  const role = primaryVisibleRole(user)
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    roleName: role?.name ?? null,
    roleType: role?.roleType ?? null,
    status: memberStatusLabel(user),
    isLocked: user.isLocked,
    isDeactivated: user.isDeactivated,
    mustChangePassword: user.mustChangePassword,
    parentId: user.parentId,
    parentName: extras.parentName ?? user.parent?.fullName ?? user.parent?.email ?? null,
    childCount: extras.childCount ?? 0,
    walletBalance: extras.walletBalance ?? null,
    createdAt: user.createdAt.toISO(),
  }
}
