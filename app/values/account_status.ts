export const AccountStatus = {
  active: 0,
  locked: 1,
  deactivated: 2,
} as const

export type AccountStatusValue = (typeof AccountStatus)[keyof typeof AccountStatus]

export function isLoginBlockedStatus(status: AccountStatusValue): boolean {
  return status === AccountStatus.locked || status === AccountStatus.deactivated
}
