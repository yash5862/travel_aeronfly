import vine from '@vinejs/vine'

export const airportSuggestValidator = vine.create({
  q: vine.string().trim().maxLength(64).optional(),
})
