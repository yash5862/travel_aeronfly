export function coerceWalletPaise(value: unknown): number {
  const amount = Number(value)
  if (!Number.isFinite(amount)) {
    throw new Error('Invalid wallet amount')
  }
  return Math.trunc(amount)
}

export function walletSpendablePaise(account: {
  balance: unknown
  lockedBalance: unknown
}): number {
  return Math.max(0, coerceWalletPaise(account.balance) - coerceWalletPaise(account.lockedBalance))
}
