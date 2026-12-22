export const ACCOUNT_STATUS_AUDIT_ACTIONS = ['lock', 'unlock', 'deactivate', 'reactivate'] as const

export type AccountStatusAuditAction = (typeof ACCOUNT_STATUS_AUDIT_ACTIONS)[number]

export const ACCOUNT_STATUS_AUDIT_ACTION_LABELS: Record<AccountStatusAuditAction, string> = {
  lock: 'Locked',
  unlock: 'Unlocked',
  deactivate: 'Deactivated',
  reactivate: 'Reactivated',
}
