import hash from '@adonisjs/core/services/hash'
import { type DateTime } from 'luxon'
import Role from '#models/role'
import User from '#models/user'
import FlightBooking from '#models/flight_booking'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import { AccountStatus, type AccountStatusValue } from '#values/account_status'
import { INITIAL_ROLES } from '#database/seed/core/initial_roles'
import { FlightBookingStatus } from '#constants/flights/booking_status'

export async function seedRoles() {
  for (const definition of INITIAL_ROLES) {
    const role = await Role.updateOrCreate(
      { slug: definition.slug },
      {
        name: definition.name,
        slug: definition.slug,
        hierarchyLevel: definition.hierarchyLevel,
        isSystem: definition.isSystem,
        isHidden: definition.isHidden,
        roleType: definition.roleType,
      }
    )
    await role.syncPermissions(definition.permissionKeys)
  }
}

export async function createUserWithRole(input: {
  email: string
  password?: string
  phone?: string | null
  roleSlug: string
  accountStatus?: AccountStatusValue
  parentId?: number | null
  tpin?: string | null
}) {
  const role = await Role.findByOrFail('slug', input.roleSlug)
  const user = await User.create({
    email: input.email,
    fullName: input.email,
    phone: input.phone ?? null,
    password: input.password ?? 'Password@123',
    accountStatus: input.accountStatus ?? AccountStatus.active,
    parentId: input.parentId ?? null,
    tpin: input.tpin ? await hash.make(input.tpin) : null,
  })
  await user.related('roles').sync([role.id])
  return user
}

export async function passwordMatches(user: User, plain: string) {
  return hash.verify(user.password, plain)
}

export function asBrowserPage<T extends { header: (name: string, value: string) => T }>(
  request: T
) {
  return request.header('Accept', 'text/html')
}

let bookingSeq = 0

export async function createFlightBooking(input: {
  userId: number
  origin?: string
  destination?: string
  status?: string
  amountPaise?: number
  pnr?: string | null
  checkoutReferenceId?: string
  createdAt?: DateTime
}) {
  bookingSeq += 1
  const suffix = `${Date.now()}-${bookingSeq}`
  const search = await FlightSearch.create({
    userId: input.userId,
    clientReferenceId: `SRC-${suffix}`,
    traceId: `trace-${suffix}`,
    journeyType: 'oneway',
    origin: input.origin ?? 'DEL',
    destination: input.destination ?? 'BOM',
    departureDate: '2026-12-13',
    adults: 1,
    children: 0,
    infants: 0,
    cabinClass: 'economy',
    status: 'searched',
  })
  const quote = await FlightQuote.create({
    flightSearchId: search.id,
    userId: input.userId,
    clientReferenceId: `QTE-${suffix}`,
    traceId: `trace-${suffix}`,
    token: `token-${suffix}`,
    priceChanged: false,
    isLcc: false,
    passportRequiredAtBook: false,
    passportRequiredAtTicket: false,
    quotedPaise: input.amountPaise ?? 711600,
    currency: 'INR',
    status: 'quoted',
  })
  const booking = await FlightBooking.create({
    userId: input.userId,
    flightQuoteId: quote.id,
    flightSearchId: search.id,
    checkoutReferenceId: input.checkoutReferenceId ?? `TKT-${suffix}`,
    status: input.status ?? FlightBookingStatus.ticketed,
    isLcc: false,
    amountPaise: input.amountPaise ?? 711600,
    pnr: input.pnr === undefined ? 'ABC123' : input.pnr,
  })
  if (input.createdAt) {
    booking.createdAt = input.createdAt
    await booking.save()
  }
  return booking
}
