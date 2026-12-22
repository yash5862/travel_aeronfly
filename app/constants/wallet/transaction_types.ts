export const WalletTransactionType = {
  topup: 'topup',
  debit: 'debit',
  refund: 'refund',
  revert: 'revert',
  lock: 'lock',
  unlock: 'unlock',
} as const

export type WalletTransactionTypeValue =
  (typeof WalletTransactionType)[keyof typeof WalletTransactionType]
