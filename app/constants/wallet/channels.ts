export const AccountTransactionChannel = {
  travel: 'travel',
  admin: 'admin',
  wallet: 'wallet',
  system: 'system',
} as const

export type AccountTransactionChannelValue =
  (typeof AccountTransactionChannel)[keyof typeof AccountTransactionChannel]
