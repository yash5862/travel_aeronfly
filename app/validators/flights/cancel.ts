import vine from '@vinejs/vine'

export const flightCancelValidator = vine.create({
  reason: vine.string().trim().minLength(1).maxLength(128),
  remarks: vine.string().trim().minLength(1).maxLength(256),
})
