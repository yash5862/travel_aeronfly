import { test } from '@japa/runner'
import Account from '#models/account'
import FlightBooking from '#models/flight_booking'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  bookSuccess,
  fareQuoteNonLcc,
  fareQuoteSuccess,
  fareRuleSuccess,
  fetchBookingsFailed,
  fetchBookingsSuccess,
  fetchBookingsSuccessWithoutPnr,
  searchSuccess,
} from '../fixtures/aeronfly.js'

const passenger = {
  title: 'Mr',
  fname: 'Rahul',
  lname: 'Verma',
  mobile: '9876543210',
  email: 'rahul.verma@example.com',
  passengerType: 'adult',
  dob: '1985-04-10',
  gender: 'M',
  address: '123 Green Street',
  city: 'Delhi',
  country: 'India',
  countryCode: 'IN',
}

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

function abortTicket() {
  const error = new Error('The operation was aborted.')
  error.name = 'AbortError'
  throw error
}

async function quoteForRetailer(client: any, email: string) {
  const login = await signIn(client, email)
  await client
    .post('/flights/search')
    .withSession(login.session())
    .form({
      journeyType: 'oneway',
      origin: 'DEL',
      destination: 'BOM',
      departureDate: '2026-12-13',
      adults: 1,
      children: 0,
      infants: 0,
      cabinClass: 'economy',
    })
    .redirects(0)
  const search = await FlightSearch.query().orderBy('id', 'desc').firstOrFail()
  await client
    .post(`/flights/searches/${search.id}/quote`)
    .withSession(login.session())
    .form({ token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW' })
    .redirects(0)
  const quote = await FlightQuote.query().orderBy('id', 'desc').firstOrFail()
  return { login, quote }
}

async function checkoutAwaiting(client: any, email: string, options: { nonLcc?: boolean } = {}) {
  const called: Array<{ url: string; body: Record<string, unknown> }> = []
  setAeronflyTransport({
    async post(url, _headers, body) {
      called.push({ url, body })
      if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
      if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
      if (url.endsWith('/fare_quote')) {
        return { status: 200, body: options.nonLcc ? fareQuoteNonLcc : fareQuoteSuccess }
      }
      if (url.endsWith('/book')) return { status: 200, body: bookSuccess }
      if (url.endsWith('/ticket')) abortTicket()
      return { status: 404, body: { message: 'unexpected path' } }
    },
  })

  const { login, quote } = await quoteForRetailer(client, email)
  await client
    .post(`/flights/quotes/${quote.id}/checkout`)
    .withSession(login.session())
    .json({ passengers: [passenger] })
    .redirects(0)

  const booking = await FlightBooking.query().orderBy('id', 'desc').firstOrFail()
  return { login, booking, called }
}

test.group('Reconcile', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    return () => blockAeronflyTransportForTests()
  })

  test('shows passengers, vendor booking id, and ledger ids', async ({ client }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-show',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) {
          return {
            status: 200,
            body: {
              status: 'SUCCESS',
              result: { pnr: '859A5U', booking_id: 1995801, price_changed: false },
            },
          }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    const { login, quote } = await quoteForRetailer(client, 'retailer@latrixworld.in')
    await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({ passengers: [passenger] })
      .redirects(0)
    const booking = await FlightBooking.firstOrFail()

    const page = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('bookings/show')
    page.assertTextIncludes('1995801')
    page.assertTextIncludes('Rahul')
    page.assertTextIncludes(String(booking.debitTransactionId))
  })

  test('tickets an awaiting booking when fetch returns SUCCESS and a PNR', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-ok',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', {
      nonLcc: true,
    })
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.awaiting,
      vendor_booking_id: '1995801',
    })

    const called: Array<{ url: string; body: Record<string, unknown> }> = []
    setAeronflyTransport({
      async post(url, _headers, body) {
        called.push({ url, body })
        if (url.endsWith('/fetch_bookings')) return { status: 200, body: fetchBookingsSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    const response = await client
      .post(`/bookings/${booking.id}/reconcile`)
      .withSession(login.session())
      .redirects(0)

    response.assertStatus(302)
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      pnr: '859A5U',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
    assert.equal(called.length, 1)
    assert.isTrue(called[0]?.url.endsWith('/fetch_bookings'))
    assert.equal(called[0]?.body.booking_id, 1995801)
    assert.equal(called[0]?.body.client_referenceId, booking.checkoutReferenceId)
    await db.assertHas('aeronfly_api_logs', { endpoint: 'fetch_bookings' })
  })

  test('refunds when fetch proves the ticket was not issued', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-fail',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', {
      nonLcc: true,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/fetch_bookings')) return { status: 200, body: fetchBookingsFailed }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client.post(`/bookings/${booking.id}/reconcile`).withSession(login.session()).redirects(0)

    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.failed })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
    await db.assertHas('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
      type: 'refund',
      amount: 785200,
    })
  })

  test('keeps SUCCESS without a PNR awaiting and does not refund', async ({
    client,
    db,
    assert,
  }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-nopnr',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', {
      nonLcc: true,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/fetch_bookings')) {
          return { status: 200, body: fetchBookingsSuccessWithoutPnr }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client.post(`/bookings/${booking.id}/reconcile`).withSession(login.session()).redirects(0)

    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.awaiting })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('keeps a timeout awaiting and does not refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-timeout',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', {
      nonLcc: true,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/fetch_bookings')) abortTicket()
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client.post(`/bookings/${booking.id}/reconcile`).withSession(login.session()).redirects(0)

    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.awaiting })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('keeps awaiting when the vendor booking id is missing', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-missing',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking, called } = await checkoutAwaiting(client, 'retailer@latrixworld.in')
    assert.isNull(booking.vendorBookingId)

    const fetchCalls: string[] = []
    setAeronflyTransport({
      async post(url) {
        fetchCalls.push(url)
        return { status: 200, body: fetchBookingsSuccess }
      },
    })

    await client.post(`/bookings/${booking.id}/reconcile`).withSession(login.session()).redirects(0)

    const updated = await FlightBooking.findOrFail(booking.id)
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.awaiting })
    assert.include(updated.errorMessage ?? '', 'vendor booking id is missing')
    assert.equal(fetchCalls.length, 0)
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
    assert.isFalse(called.some((row) => row.url.endsWith('/fetch_bookings')))
  })

  test('denies reconcile without booking permissions', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-deny',
      channel: AccountTransactionChannel.admin,
    })
    const { booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', { nonLcc: true })
    await createUserWithRole({ email: 'kyc@latrixworld.in', roleSlug: 'kyc_manager' })
    const login = await signIn(client, 'kyc@latrixworld.in')

    const response = await asBrowserPage(
      client.post(`/bookings/${booking.id}/reconcile`).withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('hides another retailer booking behind not found', async ({ client }) => {
    const owner = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: owner.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-other',
      channel: AccountTransactionChannel.admin,
    })
    const { booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', { nonLcc: true })
    await createUserWithRole({ email: 'other@latrixworld.in', roleSlug: 'retailer' })
    const otherLogin = await signIn(client, 'other@latrixworld.in')

    const show = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(otherLogin.session())
    )
    show.assertStatus(404)
    show.assertTextIncludes('errors/not_found')

    const reconcile = await asBrowserPage(
      client.post(`/bookings/${booking.id}/reconcile`).withSession(otherLogin.session())
    )
    reconcile.assertStatus(404)
    reconcile.assertTextIncludes('errors/not_found')
  })

  test('lets staff with report access reconcile an awaiting booking', async ({ client, db }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-reconcile-staff',
      channel: AccountTransactionChannel.admin,
    })
    const { booking } = await checkoutAwaiting(client, 'retailer@latrixworld.in', { nonLcc: true })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/fetch_bookings')) return { status: 200, body: fetchBookingsSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')

    const page = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(adminLogin.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('canReconcile')

    await client
      .post(`/bookings/${booking.id}/reconcile`)
      .withSession(adminLogin.session())
      .redirects(0)

    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      pnr: '859A5U',
    })
  })
})
