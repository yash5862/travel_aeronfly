import vine from '@vinejs/vine'

export const accountStatusReasonValidator = vine.create({
  reason: vine.string().trim().minLength(10).maxLength(500),
})
