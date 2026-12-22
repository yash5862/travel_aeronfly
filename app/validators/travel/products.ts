import vine from '@vinejs/vine'

const date = vine
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/)

export const hotelLocationValidator = vine.create({
  query: vine.string().trim().minLength(2).maxLength(64),
})

export const hotelSearchValidator = vine.create({
  locationQuery: vine.string().trim().maxLength(64).optional(),
  locationType: vine.enum(['country', 'city', 'hotel'] as const),
  locationId: vine.string().trim().minLength(1).maxLength(64),
  checkinDate: date,
  checkoutDate: date,
  nationality: vine.string().trim().toUpperCase().fixedLength(2),
  adults: vine.number().withoutDecimals().min(1).max(9),
  children: vine.number().withoutDecimals().min(0).max(9),
})

export const hotelRoomValidator = vine.create({
  hotelCode: vine.string().trim().minLength(1).maxLength(64),
})

export const hotelPreBookValidator = vine.create({
  hotelCode: vine.string().trim().minLength(1).maxLength(64),
  reservationCode: vine.string().trim().minLength(1).maxLength(2048),
})

export const hotelCheckoutValidator = vine.create({
  title: vine.string().trim().minLength(1).maxLength(8),
  firstName: vine.string().trim().minLength(1).maxLength(64),
  lastName: vine.string().trim().minLength(1).maxLength(64),
  mobile: vine
    .string()
    .trim()
    .regex(/^\d{10}$/),
  email: vine.string().trim().email(),
  city: vine.string().trim().minLength(1).maxLength(64),
  state: vine.string().trim().minLength(1).maxLength(64),
  pincode: vine.string().trim().minLength(4).maxLength(12),
})

export const busSearchValidator = vine.create({
  originId: vine.string().trim().regex(/^\d+$/),
  destinationId: vine.string().trim().regex(/^\d+$/),
  departureDate: date,
})

export const busSelectValidator = vine.create({
  token: vine.string().trim().minLength(1).maxLength(128),
})

export const busCheckoutValidator = vine.create({
  token: vine.string().trim().minLength(1).maxLength(128),
  seatNo: vine.string().trim().minLength(1).maxLength(16),
  boardingPointId: vine.string().trim().regex(/^\d+$/),
  droppingPointId: vine.string().trim().regex(/^\d+$/),
  fname: vine.string().trim().minLength(1).maxLength(64),
  lname: vine.string().trim().minLength(1).maxLength(64),
  gender: vine.enum(['M', 'F'] as const),
  age: vine.number().withoutDecimals().min(1).max(120),
  email: vine.string().trim().email(),
  mobile: vine
    .string()
    .trim()
    .regex(/^\d{10}$/),
  address: vine.string().trim().minLength(1).maxLength(128),
})

export const transferSearchValidator = vine.create({
  countryCode: vine.string().trim().toUpperCase().fixedLength(2),
  destinationId: vine.string().trim().regex(/^\d+$/),
  pickupCategory: vine.string().trim().minLength(1).maxLength(32),
  pickupCode: vine.string().trim().minLength(1).maxLength(64),
  dropoffCategory: vine.string().trim().minLength(1).maxLength(32),
  dropoffCode: vine.string().trim().minLength(1).maxLength(64),
  pickupDate: date,
  pickupTime: vine
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/),
  adults: vine.number().withoutDecimals().min(1).max(9),
})

export const transferCheckoutValidator = vine.create({
  token: vine.string().trim().minLength(1).maxLength(64),
  vehicleId: vine.string().trim().minLength(1).maxLength(64),
  title: vine.string().trim().minLength(1).maxLength(8),
  fname: vine.string().trim().minLength(1).maxLength(64),
  lname: vine.string().trim().minLength(1).maxLength(64),
  mobile: vine
    .string()
    .trim()
    .regex(/^\d{10}$/),
  pan: vine.string().trim().maxLength(16).optional(),
  pickupDescription: vine.string().trim().maxLength(100).optional(),
  dropoffDescription: vine.string().trim().maxLength(100).optional(),
})

export const insuranceSearchValidator = vine.create({
  category: vine.string().trim().minLength(1).maxLength(32),
  coverageRegion: vine.string().trim().minLength(1).maxLength(64),
  planType: vine.string().trim().minLength(1).maxLength(32),
  departureDate: date,
  passengerCount: vine.number().withoutDecimals().min(1).max(9),
  passengerAge: vine.number().withoutDecimals().min(0).max(120),
})

export const insuranceCheckoutValidator = vine.create({
  token: vine.string().trim().minLength(1).maxLength(64),
  title: vine.string().trim().minLength(1).maxLength(8),
  fname: vine.string().trim().minLength(1).maxLength(64),
  lname: vine.string().trim().minLength(1).maxLength(64),
  gender: vine.enum(['M', 'F'] as const),
  dob: date,
  mobile: vine
    .string()
    .trim()
    .regex(/^\d{10}$/),
  email: vine.string().trim().email(),
  addressLine1: vine.string().trim().minLength(1).maxLength(128),
  city: vine.string().trim().minLength(1).maxLength(64),
  countryCode: vine.string().trim().minLength(2).maxLength(8),
  pincode: vine.string().trim().minLength(4).maxLength(12),
  destination: vine.string().trim().minLength(1).maxLength(64),
  passportCountry: vine.string().trim().minLength(2).maxLength(8),
  beneficiaryTitle: vine.string().trim().minLength(1).maxLength(8),
  beneficiaryFullName: vine.string().trim().minLength(1).maxLength(64),
})

export const travelCancelValidator = vine.create({
  remarks: vine.string().trim().minLength(2).maxLength(200),
})
