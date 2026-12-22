import vine from '@vinejs/vine'

const passenger = vine.object({
  title: vine.enum(['Mr', 'Mrs', 'Ms', 'Miss', 'Mstr'] as const),
  fname: vine.string().trim().minLength(1).maxLength(64),
  lname: vine.string().trim().minLength(1).maxLength(64),
  mobile: vine
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/),
  email: vine.string().trim().email(),
  passengerType: vine.enum(['adult', 'child', 'infant'] as const),
  dob: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: vine.enum(['M', 'F'] as const),
  address: vine.string().trim().minLength(1).maxLength(128),
  city: vine.string().trim().minLength(1).maxLength(64),
  country: vine.string().trim().minLength(1).maxLength(64),
  countryCode: vine.string().trim().toUpperCase().fixedLength(2),
  passportNumber: vine.string().trim().maxLength(32).optional(),
  passportExpiry: vine
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

export const flightCheckoutValidator = vine.create({
  passengers: vine.array(passenger).minLength(1).maxLength(9),
})

export const walletLoadValidator = vine.create({
  email: vine.string().trim().email(),
  amountRupees: vine.number().positive(),
})
