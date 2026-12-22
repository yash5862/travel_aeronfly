import { permissions } from '#start/permissions'
import type { RoleType } from '#constants/members/role_types'
import { CTO_SLUG, SUPER_ADMIN_SLUG } from '#constants/system/system_roles'

const TIER_MEMBER_BASE = {
  'report.flight.view': true,
  'report.hotel.view': true,
  'report.bus.view': true,
  'report.transfer.view': true,
  'report.insurance.view': true,
  'account.view': true,
  'account.favoriteView': true,
  'account.exportLedger': true,
} as const

const TIER_RETAILER = {
  ...TIER_MEMBER_BASE,
  'service.flight': true,
  'service.hotel': true,
  'service.bus': true,
  'service.transfer': true,
  'service.insurance': true,
} as const

const TIER_DISTRIBUTOR = {
  ...TIER_MEMBER_BASE,
  'report.flight.export': true,
  'member.view': true,
  'member.export': true,
  'member.create': true,
  'member.update': true,
  'member.reset2fa': true,
  'member.resetTpin': true,
  'member.resendInvite': true,
  'account.transfer': true,
  'account.favoriteManage': true,
  'account.downlineView': true,
  'report.platformDownline.view': true,
  'report.platformDownline.export': true,
} as const

const TIER_ADMIN = {
  ...TIER_DISTRIBUTOR,
  'account.revert': true,
  'account.lock': true,
  'account.unlock': true,
  'account.load': true,
  'account.filterType': true,
  'account.viewLockEntries': true,
  'account.viewMemberBalance': true,
  'account.viewMemberDownlineSummary': true,
  'account.viewMemberLedger': true,
  'account.exportMemberLedger': true,
  'member.changeRole': true,
  'member.lock': true,
  'member.unlock': true,
  'employee.view': true,
  'employee.create': true,
  'employee.export': true,
  'admin:role.view': true,
  'admin:role.update': true,
  'admin:role.create': true,
  'admin:permission.view': true,
  'admin:permission.update': true,
  'admin:systemSettings.view': true,
  'admin:systemSettings.update': true,
  'audit:activityLog.view': true,
  'audit:accountStatus.view': true,
  'audit:flightApiLog.view': true,
} as const

const TIER_OPERATION_SUPERVISOR = {
  'member.view': true,
  'report.flight.view': true,
  'report.hotel.view': true,
  'report.bus.view': true,
  'report.transfer.view': true,
  'report.insurance.view': true,
  'report.flight.export': true,
  'account.viewMemberBalance': true,
  'account.viewMemberLedger': true,
  'audit:activityLog.view': true,
  'audit:flightApiLog.view': true,
} as const

const TIER_FINANCE_MANAGER = {
  'member.view': true,
  'report.flight.view': true,
  'report.hotel.view': true,
  'report.bus.view': true,
  'report.transfer.view': true,
  'report.insurance.view': true,
  'report.flight.export': true,
  'account.view': true,
  'account.viewMemberBalance': true,
  'account.viewMemberLedger': true,
  'account.exportMemberLedger': true,
  'account.load': true,
  'audit:activityLog.view': true,
  'audit:flightApiLog.view': true,
} as const

const TIER_KYC_MANAGER = {
  'member.view': true,
  'account.viewMemberBalance': true,
  'audit:activityLog.view': true,
  'audit:accountStatus.view': true,
} as const

function keysOf(tier: Record<string, true>) {
  return Object.keys(tier).map((key) =>
    permissions.getKey(key as Parameters<typeof permissions.getKey>[0])
  )
}

function allActivePermissionKeys() {
  return permissions
    .all()
    .filter((entry) => !entry.inactive)
    .map((entry) => entry.key)
}

function superAdminPermissionKeys() {
  const excluded = new Set<string>([permissions.getKey('member.delete')])
  return allActivePermissionKeys().filter((key) => !excluded.has(key))
}

export type InitialRoleSeed = {
  slug: string
  name: string
  hierarchyLevel: number
  isHidden: boolean
  isSystem: boolean
  roleType: RoleType
  permissionKeys: string[]
}

export const INITIAL_ROLES: InitialRoleSeed[] = [
  {
    slug: SUPER_ADMIN_SLUG,
    name: 'Super Admin',
    hierarchyLevel: 0,
    isHidden: true,
    isSystem: true,
    roleType: 'staff',
    permissionKeys: superAdminPermissionKeys(),
  },
  {
    slug: CTO_SLUG,
    name: 'CTO',
    hierarchyLevel: 5,
    isHidden: true,
    isSystem: true,
    roleType: 'staff',
    permissionKeys: allActivePermissionKeys(),
  },
  {
    slug: 'admin',
    name: 'Admin',
    hierarchyLevel: 10,
    isHidden: false,
    isSystem: false,
    roleType: 'staff',
    permissionKeys: keysOf(TIER_ADMIN),
  },
  {
    slug: 'operation_supervisor',
    name: 'Operation Supervisor',
    hierarchyLevel: 11,
    isHidden: false,
    isSystem: false,
    roleType: 'employee',
    permissionKeys: keysOf(TIER_OPERATION_SUPERVISOR),
  },
  {
    slug: 'finance_manager',
    name: 'Finance Manager',
    hierarchyLevel: 12,
    isHidden: false,
    isSystem: false,
    roleType: 'employee',
    permissionKeys: keysOf(TIER_FINANCE_MANAGER),
  },
  {
    slug: 'kyc_manager',
    name: 'KYC Manager',
    hierarchyLevel: 13,
    isHidden: false,
    isSystem: false,
    roleType: 'employee',
    permissionKeys: keysOf(TIER_KYC_MANAGER),
  },
  {
    slug: 'super_distributor',
    name: 'Super Distributor',
    hierarchyLevel: 20,
    isHidden: false,
    isSystem: false,
    roleType: 'member',
    permissionKeys: keysOf(TIER_DISTRIBUTOR),
  },
  {
    slug: 'master_distributor',
    name: 'Master Distributor',
    hierarchyLevel: 30,
    isHidden: false,
    isSystem: false,
    roleType: 'member',
    permissionKeys: keysOf(TIER_DISTRIBUTOR),
  },
  {
    slug: 'distributor',
    name: 'Distributor',
    hierarchyLevel: 40,
    isHidden: false,
    isSystem: false,
    roleType: 'member',
    permissionKeys: keysOf(TIER_DISTRIBUTOR),
  },
  {
    slug: 'retailer',
    name: 'Retailer',
    hierarchyLevel: 50,
    isHidden: false,
    isSystem: false,
    roleType: 'member',
    permissionKeys: keysOf(TIER_RETAILER),
  },
]
