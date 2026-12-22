import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import type { PermissionKey } from '#start/permissions'

type PermissionAccessLike = {
  allows: (permission: PermissionKey) => boolean
}

/** Staff with account.viewMemberBalance may see locked/spendable wallet breakdown. */
export function canViewWalletLockedBreakdown(access: PermissionAccessLike): boolean {
  return access.allows('account.viewMemberBalance')
}

export type WalletBalancePayload = {
  balance: number
  lockedBalance: number
  spendable: number
}

export function walletBalancePayloadForViewer(
  wallet: { balance: unknown; lockedBalance: unknown },
  canViewLockedBreakdown: boolean
): WalletBalancePayload {
  const balance = coerceWalletPaise(wallet.balance)
  const lockedBalance = coerceWalletPaise(wallet.lockedBalance)
  return {
    balance,
    lockedBalance: canViewLockedBreakdown ? lockedBalance : 0,
    spendable: walletSpendablePaise({ balance, lockedBalance }),
  }
}
