export const AUDIT_MENU_VIEW_PERMISSIONS = [
  'audit:activityLog.view',
  'audit:accountStatus.view',
  'audit:flightApiLog.view',
] as const

export type AuditNavItem = {
  key: string
  label: string
  href: string
  permission: string
}

export const AUDIT_NAV_ITEMS: AuditNavItem[] = [
  {
    key: 'activity-logs',
    label: 'Activity logs',
    href: '/audit/activity-logs',
    permission: 'audit:activityLog.view',
  },
  {
    key: 'account-status-history',
    label: 'Account status history',
    href: '/audit/account-status-history',
    permission: 'audit:accountStatus.view',
  },
  {
    key: 'flight-api-logs',
    label: 'Flight API logs',
    href: '/audit/flight-api-logs',
    permission: 'audit:flightApiLog.view',
  },
]
