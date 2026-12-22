import vine from '@vinejs/vine'

export const hotelLocationSuggestValidator = vine.create({
  q: vine.string().trim().minLength(2).maxLength(64),
})

export const busCitySuggestValidator = vine.create({
  q: vine.string().trim().maxLength(32).optional(),
})
