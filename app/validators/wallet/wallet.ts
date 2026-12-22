import vine from '@vinejs/vine'

const walletTpinRule = vine
  .string()
  .fixedLength(4)
  .regex(/^\d{4}$/)

export const walletTransferValidator = vine.create({
  toUserId: vine.number().positive(),
  amount: vine.number().positive().min(1).withoutDecimals(),
  description: vine.string().trim().maxLength(255).optional(),
  tpin: walletTpinRule,
  idempotencyKey: vine.string().trim().minLength(8).maxLength(128),
})

export const walletMemberAmountValidator = vine.create({
  userId: vine.number().positive(),
  amount: vine.number().positive().min(1).withoutDecimals(),
  description: vine.string().trim().maxLength(255).optional(),
  tpin: walletTpinRule,
  idempotencyKey: vine.string().trim().minLength(8).maxLength(128),
})

export const accountLoadBalanceValidator = vine.create({
  amount: vine.number().positive().min(1).withoutDecimals(),
  description: vine.string().trim().maxLength(255).optional(),
  tpin: walletTpinRule,
  idempotencyKey: vine.string().trim().minLength(8).maxLength(128),
})

export const accountFavoriteValidator = vine.create({
  userId: vine.number().positive(),
})
