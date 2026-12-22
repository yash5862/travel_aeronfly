import { test } from '@japa/runner'
import Account from '#models/account'
import HotelBooking from '#models/hotel_booking'
import HotelSearch from '#models/hotel_search'
import BusBooking from '#models/bus_booking'
import BusSearch from '#models/bus_search'
import TransferBooking from '#models/transfer_booking'
import TransferSearch from '#models/transfer_search'
import InsuranceBooking from '#models/insurance_booking'
import InsuranceSearch from '#models/insurance_search'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  busBoardingSuccess,
  busBookHardFail,
  busBookSuccess,
  busBookSuccessWithoutBookingId,
  busCancelFailed,
  busBlockSuccess,
  busCancelAcknowledged,
  busCancelConfirmed,
  busCancelPending,
  busCancelUnassigned,
  busSearchSuccess,
  busSeatLayoutSuccess,
  hotelBookHardFail,
  hotelBookSuccess,
  hotelBookSuccessWithoutBookingId,
  hotelCancelFailed,
  hotelBookingDetailsConfirmedRefund,
  hotelCancelAcknowledged,
  hotelCancelPending,
  hotelCancelUnassigned,
  hotelLocations,
  hotelPreBookSuccess,
  hotelRoomsSuccess,
  hotelSearchSuccess,
  insuranceBookHardFail,
  insuranceBookSuccess,
  insuranceBookingDetailsConfirmedRefund,
  insuranceCancelAcknowledged,
  insuranceCancelPending,
  insuranceCancelUnassigned,
  insuranceCancelFailed,
  insuranceConfirmIncomplete,
  insuranceConfirmSuccess,
  insuranceSearchSuccess,
  transferBookHardFail,
  transferBookSuccess,
  transferCancelAcknowledged,
  transferCancelConfirmed,
  transferCancelPending,
  transferCancelUnassigned,
  transferCancelFailed,
  transferConfirmIncomplete,
  transferConfirmSuccess,
  transferSearchSuccess,
} from '../fixtures/travel_products.js'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

function abortCall() {
  const error = new Error('The operation was aborted.')
  error.name = 'AbortError'
  throw error
}

function hotelTransport(overrides?: {
  book?: unknown
  bookTimeout?: boolean
  cancel?: unknown
  details?: unknown
  called?: string[]
}) {
  return {
    async get(url: string) {
      overrides?.called?.push(url)
      if (url.includes('/hotel/locations')) return { status: 200, body: hotelLocations }
      if (url.includes('/hotel/search_hotel/')) return { status: 200, body: hotelSearchSuccess }
      return { status: 404, body: { message: 'unexpected get' } }
    },
    async post(url: string) {
      overrides?.called?.push(url)
      if (url.includes('/hotel/search_hotel')) return { status: 200, body: hotelSearchSuccess }
      if (url.includes('/hotel/room_details')) return { status: 200, body: hotelRoomsSuccess }
      if (url.includes('/hotel/pre_book')) return { status: 200, body: hotelPreBookSuccess }
      if (url.includes('/hotel/book')) {
        if (overrides?.bookTimeout) abortCall()
        return { status: 200, body: overrides?.book ?? hotelBookSuccess }
      }
      if (url.includes('/hotel/get_booking_details')) {
        return { status: 200, body: overrides?.details ?? hotelBookingDetailsConfirmedRefund }
      }
      if (url.includes('/hotel/cancel')) {
        return { status: 200, body: overrides?.cancel ?? hotelCancelAcknowledged }
      }
      return { status: 404, body: { message: 'unexpected path' } }
    },
  }
}

function busTransport(overrides?: {
  book?: unknown
  bookTimeout?: boolean
  cancel?: unknown
  cancelStatus?: unknown
  called?: string[]
}) {
  return {
    async post(url: string) {
      overrides?.called?.push(url)
      if (url.includes('/bus/search')) return { status: 200, body: busSearchSuccess }
      if (url.includes('/bus/seat_layout')) return { status: 200, body: busSeatLayoutSuccess }
      if (url.includes('/bus/boarding_point')) return { status: 200, body: busBoardingSuccess }
      if (url.includes('/bus/block')) return { status: 200, body: busBlockSuccess }
      if (url.includes('/bus/book')) {
        if (overrides?.bookTimeout) abortCall()
        return { status: 200, body: overrides?.book ?? busBookSuccess }
      }
      if (url.includes('/bus/cancellation_details')) {
        return { status: 200, body: overrides?.cancelStatus ?? busCancelConfirmed }
      }
      if (url.includes('/bus/cancel'))
        return { status: 200, body: overrides?.cancel ?? busCancelAcknowledged }
      return { status: 404, body: { message: 'unexpected path' } }
    },
  }
}

function transferTransport(overrides?: {
  book?: unknown
  bookTimeout?: boolean
  confirm?: unknown
  cancel?: unknown
  cancelStatus?: unknown
  details?: unknown
  called?: string[]
}) {
  return {
    async post(url: string) {
      overrides?.called?.push(url)
      if (url.includes('/transfer/search')) return { status: 200, body: transferSearchSuccess }
      if (url.includes('/transfer/confirm_booking')) {
        return { status: 200, body: overrides?.confirm ?? transferConfirmSuccess }
      }
      if (url.includes('/transfer/booking_details')) {
        return {
          status: 200,
          body: overrides?.details ?? {
            status: 'SUCCESS',
            data: { booking_id: '8001', booking_confirmed: true },
          },
        }
      }
      if (url.includes('/transfer/book')) {
        if (overrides?.bookTimeout) abortCall()
        return { status: 200, body: overrides?.book ?? transferBookSuccess }
      }
      if (url.includes('/transfer/cancellation_status')) {
        return { status: 200, body: overrides?.cancelStatus ?? transferCancelConfirmed }
      }
      if (url.includes('/transfer/cancel')) {
        return { status: 200, body: overrides?.cancel ?? transferCancelPending }
      }
      return { status: 404, body: { message: 'unexpected path' } }
    },
  }
}

function insuranceTransport(overrides?: {
  book?: unknown
  bookTimeout?: boolean
  confirm?: unknown
  cancel?: unknown
  details?: unknown
  called?: string[]
}) {
  return {
    async post(url: string) {
      overrides?.called?.push(url)
      if (url.includes('/insurance/search')) return { status: 200, body: insuranceSearchSuccess }
      if (url.includes('/insurance/confirm_booking')) {
        return { status: 200, body: overrides?.confirm ?? insuranceConfirmSuccess }
      }
      if (url.includes('/insurance/booking_details')) {
        return { status: 200, body: overrides?.details ?? insuranceBookingDetailsConfirmedRefund }
      }
      if (url.includes('/insurance/book')) {
        if (overrides?.bookTimeout) abortCall()
        return { status: 200, body: overrides?.book ?? insuranceBookSuccess }
      }
      if (url.includes('/insurance/cancel')) {
        return { status: 200, body: overrides?.cancel ?? insuranceCancelAcknowledged }
      }
      return { status: 404, body: { message: 'unexpected path' } }
    },
  }
}

async function creditRetailer(userId: number, key: string) {
  await WalletLedgerService.credit({
    toUserId: userId,
    amount: 1_000_000,
    description: 'Opening',
    idempotencyKey: key,
    channel: AccountTransactionChannel.admin,
  })
}

async function hotelReady(client: any, login: any) {
  await client
    .post('/hotels/search')
    .withSession(login.session())
    .form({
      locationType: 'city',
      locationId: '221688',
      checkinDate: '2026-12-20',
      checkoutDate: '2026-12-22',
      nationality: 'IN',
      adults: 1,
      children: 0,
    })
    .redirects(0)
  const search = await HotelSearch.firstOrFail()
  await client
    .post(`/hotels/searches/${search.id}/rooms`)
    .withSession(login.session())
    .form({ hotelCode: 'HTL1' })
    .redirects(0)
  await client
    .post(`/hotels/searches/${search.id}/prebook`)
    .withSession(login.session())
    .form({ hotelCode: 'HTL1', reservationCode: 'RESVCODE1' })
    .redirects(0)
  return search
}

const hotelGuest = {
  title: 'Mr',
  firstName: 'Rahul',
  lastName: 'Verma',
  mobile: '9876543210',
  email: 'rahul.verma@example.com',
  city: 'Mumbai',
  state: 'MH',
  pincode: '400001',
}

async function busReady(client: any, login: any) {
  await client
    .post('/buses/search')
    .withSession(login.session())
    .form({ originId: '12', destinationId: '34', departureDate: '2026-12-20' })
    .redirects(0)
  const search = await BusSearch.firstOrFail()
  await client
    .post(`/buses/searches/${search.id}/select`)
    .withSession(login.session())
    .form({ token: 'bus-token-1' })
    .redirects(0)
  return search
}

const busPassenger = {
  token: 'bus-token-1',
  seatNo: '12',
  boardingPointId: '101',
  droppingPointId: '202',
  fname: 'Rahul',
  lname: 'Verma',
  gender: 'M',
  age: 30,
  email: 'rahul.verma@example.com',
  mobile: '9876543210',
  address: '123 Green Street',
}

async function transferReady(client: any, login: any) {
  await client
    .post('/transfers/search')
    .withSession(login.session())
    .form({
      countryCode: 'IN',
      destinationId: '99',
      pickupCategory: 'airport',
      pickupCode: 'BOM',
      dropoffCategory: 'accommodation',
      dropoffCode: 'HTL1',
      pickupDate: '2026-12-20',
      pickupTime: '12:30',
      adults: 1,
    })
    .redirects(0)
  return TransferSearch.firstOrFail()
}

const transferGuest = {
  token: '31',
  vehicleId: '41',
  title: 'Mr',
  fname: 'Rahul',
  lname: 'Verma',
  mobile: '9876543210',
}

async function insuranceReady(client: any, login: any) {
  await client
    .post('/insurance/search')
    .withSession(login.session())
    .form({
      category: 'Domestic',
      coverageRegion: 'India',
      planType: 'single_trip',
      departureDate: '2026-12-20',
      passengerCount: 1,
      passengerAge: 30,
    })
    .redirects(0)
  return InsuranceSearch.firstOrFail()
}

const insuranceGuest = {
  token: '51',
  title: 'Mr',
  fname: 'Rahul',
  lname: 'Verma',
  gender: 'M',
  dob: '1985-04-10',
  mobile: '9876543210',
  email: 'rahul.verma@example.com',
  addressLine1: '123 Green Street',
  city: 'Mumbai',
  countryCode: 'IND',
  pincode: '400001',
  destination: 'Goa',
  passportCountry: 'IN',
  beneficiaryTitle: 'Mrs',
  beneficiaryFullName: 'Anita Verma',
}

test.group('Travel products', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    setAeronflyTransport(hotelTransport())
    return () => blockAeronflyTransportForTests()
  })

  test('denies an admin without hotel use', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/hotels').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('denies an admin without bus, transfer, or insurance use', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    for (const path of ['/buses', '/transfers', '/insurance']) {
      const response = await asBrowserPage(
        client.get(path).withSession(login.session()).redirects(0)
      )
      response.assertStatus(302)
      response.assertHeader('location', '/forbidden')
    }
  })

  test('lets a retailer open hotel search', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const page = await asBrowserPage(client.get('/hotels').withSession(login.session()))
    page.assertStatus(200)
    page.assertTextIncludes('hotels/search')
  })

  test('debits the wallet before hotel book', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await db.assertHas('hotel_bookings', {
      id: booking.id,
      status: TravelBookingStatus.confirmed,
      amount_paise: 250000,
    })
    await db.assertHas('account_transactions', {
      idempotency_key: `hotel-debit:${booking.checkoutReferenceId}`,
      channel: 'travel',
      amount: 250000,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 750_000)
  })

  test('does not call hotel book when the wallet cannot cover the fare', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const called: string[] = []
    setAeronflyTransport(hotelTransport({ called }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    called.length = 0
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    assert.equal(booking.status, TravelBookingStatus.failed)
    assert.isFalse(called.some((url) => url.includes('/hotel/book')))
  })

  test('refunds a hard hotel book failure', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-fail')
    setAeronflyTransport(hotelTransport({ book: hotelBookHardFail }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await db.assertHas('hotel_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `hotel-refund:${booking.checkoutReferenceId}`,
      type: 'refund',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('leaves hotel SUCCESS without booking_id awaiting and does not refund', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-unknown')
    setAeronflyTransport(hotelTransport({ book: hotelBookSuccessWithoutBookingId }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await db.assertHas('hotel_bookings', { id: booking.id, status: TravelBookingStatus.awaiting })
    await db.assertMissing('account_transactions', {
      idempotency_key: `hotel-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 750_000)
  })

  test('leaves a hotel timeout awaiting and keeps the debit', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-timeout')
    setAeronflyTransport(hotelTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await db.assertHas('hotel_bookings', { id: booking.id, status: TravelBookingStatus.awaiting })
    await db.assertMissing('account_transactions', {
      idempotency_key: `hotel-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 750_000)
  })

  test('keeps a hotel booking confirmed when cancel FAILED', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-cancel-fail')
    setAeronflyTransport(hotelTransport({ cancel: hotelCancelFailed }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await client
      .post(`/hotels/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.confirmed)
    await db.assertMissing('account_transactions', {
      idempotency_key: `hotel-cancel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('denies staff POST cancel on another user hotel booking', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-staff-cancel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(
      client.get(`/hotels/bookings/${booking.id}`).withSession(adminLogin.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('travel/booking')
    await client
      .post(`/hotels/bookings/${booking.id}/cancel`)
      .withSession(adminLogin.session())
      .form({ remarks: 'Staff cancel' })
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.confirmed)
  })

  test('does not refund hotel cancel Unassigned, Acknowledged, or Pending', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-cancel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    for (const cancel of [hotelCancelUnassigned, hotelCancelAcknowledged, hotelCancelPending]) {
      setAeronflyTransport(hotelTransport({ cancel }))
      const search = await hotelReady(client, login)
      await client
        .post(`/hotels/searches/${search.id}/checkout`)
        .withSession(login.session())
        .form(hotelGuest)
        .redirects(0)
      const booking = await HotelBooking.query().orderBy('id', 'desc').firstOrFail()
      await client
        .post(`/hotels/bookings/${booking.id}/cancel`)
        .withSession(login.session())
        .form({ remarks: 'Change of plan' })
        .redirects(0)
      await booking.refresh()
      assert.equal(booking.status, TravelBookingStatus.cancelPending)
      await db.assertMissing('account_transactions', {
        idempotency_key: `hotel-cancel-refund:${booking.checkoutReferenceId}`,
      })
    }
  })

  test('credits a confirmed hotel cancel refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-hotel-refund')
    setAeronflyTransport(hotelTransport({ cancel: hotelCancelAcknowledged }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await hotelReady(client, login)
    await client
      .post(`/hotels/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(hotelGuest)
      .redirects(0)
    const booking = await HotelBooking.firstOrFail()
    await client
      .post(`/hotels/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await client
      .post(`/hotels/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.cancelled)
    await db.assertHas('account_transactions', {
      idempotency_key: `hotel-cancel-refund:${booking.checkoutReferenceId}`,
      amount: 200000,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 950_000)
  })

  test('debits the wallet before bus book', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus')
    setAeronflyTransport(busTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await db.assertHas('bus_bookings', {
      id: booking.id,
      status: TravelBookingStatus.confirmed,
      amount_paise: 80000,
    })
    await db.assertHas('account_transactions', {
      idempotency_key: `bus-debit:${booking.checkoutReferenceId}`,
      channel: 'travel',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 920_000)
  })

  test('does not call bus block or book when the wallet cannot cover the fare', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const called: string[] = []
    setAeronflyTransport(busTransport({ called }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    called.length = 0
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    assert.equal(booking.status, TravelBookingStatus.failed)
    assert.isFalse(called.some((url) => url.includes('/bus/block') || url.includes('/bus/book')))
  })

  test('refunds a hard bus book failure', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-fail')
    setAeronflyTransport(busTransport({ book: busBookHardFail }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await db.assertHas('bus_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `bus-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('leaves bus SUCCESS without booking_id awaiting and does not refund', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-unknown')
    setAeronflyTransport(busTransport({ book: busBookSuccessWithoutBookingId }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await db.assertHas('bus_bookings', {
      id: booking.id,
      status: TravelBookingStatus.awaiting,
      vendor_pnr: 'BUSPNR1',
    })
    await db.assertMissing('account_transactions', {
      idempotency_key: `bus-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 920_000)
  })

  test('leaves a bus timeout awaiting and keeps the debit', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-timeout')
    setAeronflyTransport(busTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await db.assertHas('bus_bookings', { id: booking.id, status: TravelBookingStatus.awaiting })
    await db.assertMissing('account_transactions', {
      idempotency_key: `bus-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 920_000)
  })

  test('keeps a bus booking confirmed when cancel FAILED', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-cancel-fail')
    setAeronflyTransport(busTransport({ cancel: busCancelFailed }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await client
      .post(`/buses/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.confirmed)
  })

  test('does not refund bus cancel Unassigned, Acknowledged, or Pending', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-cancel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    for (const cancel of [busCancelUnassigned, busCancelAcknowledged, busCancelPending]) {
      setAeronflyTransport(busTransport({ cancel }))
      const search = await busReady(client, login)
      await client
        .post(`/buses/searches/${search.id}/checkout`)
        .withSession(login.session())
        .form(busPassenger)
        .redirects(0)
      const booking = await BusBooking.query().orderBy('id', 'desc').firstOrFail()
      await client
        .post(`/buses/bookings/${booking.id}/cancel`)
        .withSession(login.session())
        .form({ remarks: 'Change of plan' })
        .redirects(0)
      await booking.refresh()
      assert.equal(booking.status, TravelBookingStatus.cancelPending)
      await db.assertMissing('account_transactions', {
        idempotency_key: `bus-cancel-refund:${booking.checkoutReferenceId}`,
      })
    }
  })

  test('credits a confirmed bus cancel refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-bus-refund')
    setAeronflyTransport(busTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await busReady(client, login)
    await client
      .post(`/buses/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(busPassenger)
      .redirects(0)
    const booking = await BusBooking.firstOrFail()
    await client
      .post(`/buses/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await client
      .post(`/buses/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.cancelled)
    await db.assertHas('account_transactions', {
      idempotency_key: `bus-cancel-refund:${booking.checkoutReferenceId}`,
      amount: 60000,
    })
  })

  test('debits the wallet before transfer book', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer')
    setAeronflyTransport(transferTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await db.assertHas('transfer_bookings', {
      id: booking.id,
      status: TravelBookingStatus.confirmed,
      amount_paise: 120000,
    })
    await db.assertHas('account_transactions', {
      idempotency_key: `transfer-debit:${booking.checkoutReferenceId}`,
      channel: 'travel',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 880_000)
  })

  test('does not call transfer book when the wallet cannot cover the fare', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const called: string[] = []
    setAeronflyTransport(transferTransport({ called }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    called.length = 0
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    assert.equal(booking.status, TravelBookingStatus.failed)
    assert.isFalse(called.some((url) => url.includes('/transfer/book')))
  })

  test('refunds a hard transfer book failure', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-fail')
    setAeronflyTransport(transferTransport({ book: transferBookHardFail }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await db.assertHas('transfer_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `transfer-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('leaves transfer confirm incomplete after book awaiting and does not refund', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-confirm-unknown')
    setAeronflyTransport(transferTransport({ confirm: transferConfirmIncomplete }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await db.assertHas('transfer_bookings', {
      id: booking.id,
      status: TravelBookingStatus.awaiting,
      vendor_booking_id: '8001',
    })
    await db.assertMissing('account_transactions', {
      idempotency_key: `transfer-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 880_000)
  })

  test('leaves a transfer timeout awaiting and keeps the debit', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-timeout')
    setAeronflyTransport(transferTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await db.assertHas('transfer_bookings', {
      id: booking.id,
      status: TravelBookingStatus.awaiting,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 880_000)
  })

  test('refunds when transfer reconcile proves the booking failed', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-reconcile-fail')
    setAeronflyTransport(transferTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    setAeronflyTransport(
      transferTransport({
        details: { status: 'FAILED', message: 'Transfer not confirmed.', data: {} },
      })
    )
    await client
      .post(`/transfers/bookings/${booking.id}/reconcile`)
      .withSession(login.session())
      .redirects(0)
    await db.assertHas('transfer_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `transfer-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('keeps a transfer booking confirmed when cancel FAILED', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-cancel-fail')
    setAeronflyTransport(transferTransport({ cancel: transferCancelFailed }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await client
      .post(`/transfers/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.confirmed)
  })

  test('does not refund transfer cancel Unassigned, Acknowledged, or Pending', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-cancel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    for (const cancel of [
      transferCancelUnassigned,
      transferCancelAcknowledged,
      transferCancelPending,
    ]) {
      setAeronflyTransport(transferTransport({ cancel }))
      const search = await transferReady(client, login)
      await client
        .post(`/transfers/searches/${search.id}/checkout`)
        .withSession(login.session())
        .form(transferGuest)
        .redirects(0)
      const booking = await TransferBooking.query().orderBy('id', 'desc').firstOrFail()
      await client
        .post(`/transfers/bookings/${booking.id}/cancel`)
        .withSession(login.session())
        .form({ remarks: 'Change of plan' })
        .redirects(0)
      await booking.refresh()
      assert.equal(booking.status, TravelBookingStatus.cancelPending)
      await db.assertMissing('account_transactions', {
        idempotency_key: `transfer-cancel-refund:${booking.checkoutReferenceId}`,
      })
    }
  })

  test('credits a confirmed transfer cancel refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-transfer-refund')
    setAeronflyTransport(transferTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await transferReady(client, login)
    await client
      .post(`/transfers/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(transferGuest)
      .redirects(0)
    const booking = await TransferBooking.firstOrFail()
    await client
      .post(`/transfers/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await client
      .post(`/transfers/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.cancelled)
    await db.assertHas('account_transactions', {
      idempotency_key: `transfer-cancel-refund:${booking.checkoutReferenceId}`,
      amount: 90000,
    })
  })

  test('debits the wallet before insurance book', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance')
    setAeronflyTransport(insuranceTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await db.assertHas('insurance_bookings', {
      id: booking.id,
      status: TravelBookingStatus.confirmed,
      amount_paise: 45000,
    })
    await db.assertHas('account_transactions', {
      idempotency_key: `insurance-debit:${booking.checkoutReferenceId}`,
      channel: 'travel',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 955_000)
  })

  test('does not call insurance book when the wallet cannot cover the fare', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const called: string[] = []
    setAeronflyTransport(insuranceTransport({ called }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    called.length = 0
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    assert.equal(booking.status, TravelBookingStatus.failed)
    assert.isFalse(called.some((url) => url.includes('/insurance/book')))
  })

  test('refunds a hard insurance book failure', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-fail')
    setAeronflyTransport(insuranceTransport({ book: insuranceBookHardFail }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await db.assertHas('insurance_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `insurance-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('leaves insurance confirm incomplete after book awaiting and does not refund', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-confirm-unknown')
    setAeronflyTransport(insuranceTransport({ confirm: insuranceConfirmIncomplete }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await db.assertHas('insurance_bookings', {
      id: booking.id,
      status: TravelBookingStatus.awaiting,
      vendor_booking_id: '6001',
    })
    await db.assertMissing('account_transactions', {
      idempotency_key: `insurance-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 955_000)
  })

  test('leaves an insurance timeout awaiting and keeps the debit', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-timeout')
    setAeronflyTransport(insuranceTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await db.assertHas('insurance_bookings', {
      id: booking.id,
      status: TravelBookingStatus.awaiting,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 955_000)
  })

  test('refunds when insurance reconcile proves the booking failed', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-reconcile-fail')
    setAeronflyTransport(insuranceTransport({ bookTimeout: true }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    setAeronflyTransport(
      insuranceTransport({
        details: { status: 'FAILED', message: 'Insurance not confirmed.', data: {} },
      })
    )
    await client
      .post(`/insurance/bookings/${booking.id}/reconcile`)
      .withSession(login.session())
      .redirects(0)
    await db.assertHas('insurance_bookings', { id: booking.id, status: TravelBookingStatus.failed })
    await db.assertHas('account_transactions', {
      idempotency_key: `insurance-refund:${booking.checkoutReferenceId}`,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })

  test('keeps an insurance booking confirmed when cancel FAILED', async ({ client, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-cancel-fail')
    setAeronflyTransport(insuranceTransport({ cancel: insuranceCancelFailed }))
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await client
      .post(`/insurance/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.confirmed)
  })

  test('does not refund insurance cancel Unassigned, Acknowledged, or Pending', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-cancel')
    const login = await signIn(client, 'retailer@latrixworld.in')
    for (const cancel of [
      insuranceCancelUnassigned,
      insuranceCancelAcknowledged,
      insuranceCancelPending,
    ]) {
      setAeronflyTransport(insuranceTransport({ cancel }))
      const search = await insuranceReady(client, login)
      await client
        .post(`/insurance/searches/${search.id}/checkout`)
        .withSession(login.session())
        .form(insuranceGuest)
        .redirects(0)
      const booking = await InsuranceBooking.query().orderBy('id', 'desc').firstOrFail()
      await client
        .post(`/insurance/bookings/${booking.id}/cancel`)
        .withSession(login.session())
        .form({ remarks: 'Change of plan' })
        .redirects(0)
      await booking.refresh()
      assert.equal(booking.status, TravelBookingStatus.cancelPending)
      await db.assertMissing('account_transactions', {
        idempotency_key: `insurance-cancel-refund:${booking.checkoutReferenceId}`,
      })
    }
  })

  test('credits a confirmed insurance cancel refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await creditRetailer(user.id, 'open-insurance-refund')
    setAeronflyTransport(insuranceTransport())
    const login = await signIn(client, 'retailer@latrixworld.in')
    const search = await insuranceReady(client, login)
    await client
      .post(`/insurance/searches/${search.id}/checkout`)
      .withSession(login.session())
      .form(insuranceGuest)
      .redirects(0)
    const booking = await InsuranceBooking.firstOrFail()
    await client
      .post(`/insurance/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ remarks: 'Change of plan' })
      .redirects(0)
    await client
      .post(`/insurance/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)
    await booking.refresh()
    assert.equal(booking.status, TravelBookingStatus.cancelled)
    await db.assertHas('account_transactions', {
      idempotency_key: `insurance-cancel-refund:${booking.checkoutReferenceId}`,
      amount: 30000,
    })
  })
})
