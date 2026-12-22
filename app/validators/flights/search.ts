import vine from '@vinejs/vine'

const iata = vine
  .string()
  .trim()
  .toUpperCase()
  .fixedLength(3)
  .regex(/^[A-Z]{3}$/)

export const flightSearchValidator = vine.create({
  journeyType: vine.enum(['oneway', 'return'] as const),
  origin: iata,
  destination: iata,
  departureDate: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  adults: vine.number().withoutDecimals().min(1).max(9),
  children: vine.number().withoutDecimals().min(0).max(9),
  infants: vine.number().withoutDecimals().min(0).max(9),
  cabinClass: vine.enum(['economy', 'premium_economy', 'business', 'first'] as const),
})

export const flightQuoteValidator = vine.create({
  token: vine.string().trim().minLength(8).maxLength(128),
})
