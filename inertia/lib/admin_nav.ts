export type AdminNavItem = {
  key: string
  label: string
  href: string
  permission: string
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    key: 'roles',
    label: 'Roles',
    href: '/admin/roles',
    permission: 'admin:role.view',
  },
  {
    key: 'permissions',
    label: 'Permissions',
    href: '/admin/permissions',
    permission: 'admin:permission.view',
  },
  {
    key: 'system-settings',
    label: 'System settings',
    href: '/admin/system-settings',
    permission: 'admin:systemSettings.view',
  },
]
