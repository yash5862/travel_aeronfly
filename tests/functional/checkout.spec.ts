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
  searchSuccess,
  ticketHardFail,
  ticketPriceChanged,
  ticketSuccess,
  ticketSuccessWithoutPnr,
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
  const search = await FlightSearch.firstOrFail()
  await client
    .post(`/flights/searches/${search.id}/quote`)
    .withSession(login.session())
    .form({ token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW' })
    .redirects(0)
  const quote = await FlightQuote.firstOrFail()
  return { login, quote }
}

test.group('Checkout', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) return { status: 200, body: ticketSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    return () => blockAeronflyTransportForTests()
  })

  test('debits the wallet and tickets an LCC fare', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-checkout',
      channel: AccountTransactionChannel.admin,
    })
    const { login, quote } = await quoteForRetailer(client, 'retailer@latrixworld.in')

    const response = await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({ passengers: [passenger] })
      .redirects(0)

    response.assertStatus(302)
    const booking = await FlightBooking.firstOrFail()
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      pnr: '859A5U',
      amount_paise: 785200,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertHas('account_transactions', {
      idempotency_key: `travel-debit:${booking.checkoutReferenceId}`,
      channel: 'travel',
      amount: 785200,
    })
  })

  test('does not call ticket when the wallet cannot cover the quote', async ({
    client,
    db,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const { login, quote } = await quoteForRetailer(client, 'retailer@latrixworld.in')

    const response = await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({ passengers: [passenger] })
      .redirects(0)

    response.assertStatus(302)
    const booking = await FlightBooking.firstOrFail()
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.failed })
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-debit:${booking.checkoutReferenceId}`,
    })
    assert.isNull(booking.debitTransactionId)
  })

  test('refunds a hard ticket failure', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-fail',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) return { status: 200, body: ticketHardFail }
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
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.failed })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
    await db.assertHas('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
      type: 'refund',
    })
  })

  test('leaves a timeout awaiting and keeps the debit', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-timeout',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) {
          const error = new Error('The operation was aborted.')
          error.name = 'AbortError'
          throw error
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
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.awaiting })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('lets staff with report access open an awaiting booking', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-staff',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) {
          const error = new Error('The operation was aborted.')
          error.name = 'AbortError'
          throw error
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

    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(adminLogin.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('bookings/show')
  })

  test('accepts the HTML passenger form and tickets the fare', async ({ client, db }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-form',
      channel: AccountTransactionChannel.admin,
    })
    const { login, quote } = await quoteForRetailer(client, 'retailer@latrixworld.in')

    const page = await asBrowserPage(
      client.get(`/flights/quotes/${quote.id}`).withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('flights/quote')

    const response = await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .form({
        'passengers[0][title]': passenger.title,
        'passengers[0][fname]': passenger.fname,
        'passengers[0][lname]': passenger.lname,
        'passengers[0][mobile]': passenger.mobile,
        'passengers[0][email]': passenger.email,
        'passengers[0][passengerType]': passenger.passengerType,
        'passengers[0][dob]': passenger.dob,
        'passengers[0][gender]': passenger.gender,
        'passengers[0][address]': passenger.address,
        'passengers[0][city]': passenger.city,
        'passengers[0][country]': passenger.country,
        'passengers[0][countryCode]': passenger.countryCode,
      })
      .redirects(0)

    response.assertStatus(302)
    const booking = await FlightBooking.firstOrFail()
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      pnr: '859A5U',
    })
  })

  test('books then tickets a non-LCC fare', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-gds',
      channel: AccountTransactionChannel.admin,
    })
    const called: string[] = []
    setAeronflyTransport({
      async post(url) {
        called.push(url)
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteNonLcc }
        if (url.endsWith('/book')) return { status: 200, body: bookSuccess }
        if (url.endsWith('/ticket')) return { status: 200, body: ticketSuccess }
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
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      is_lcc: false,
      pnr: '859A5U',
    })
    assert.isTrue(called.some((url) => url.endsWith('/book')))
    assert.isTrue(called.some((url) => url.endsWith('/ticket')))
  })

  test('leaves SUCCESS without a PNR awaiting and does not refund', async ({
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
      idempotencyKey: 'open-unknown-pnr',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) return { status: 200, body: ticketSuccessWithoutPnr }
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
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.awaiting,
      vendor_booking_id: '1995801',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('refunds when the supplier changes the fare after debit', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-price',
      channel: AccountTransactionChannel.admin,
    })
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        if (url.endsWith('/ticket')) return { status: 200, body: ticketPriceChanged }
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
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.failed })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
    await db.assertHas('account_transactions', {
      idempotency_key: `travel-refund:${booking.checkoutReferenceId}`,
      type: 'refund',
    })
  })

  test('does not debit twice when the same quote is checked out again', async ({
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
      idempotencyKey: 'open-once',
      channel: AccountTransactionChannel.admin,
    })
    const { login, quote } = await quoteForRetailer(client, 'retailer@latrixworld.in')

    await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({ passengers: [passenger] })
      .redirects(0)
    await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({ passengers: [passenger] })
      .redirects(0)

    await db.assertCount('flight_bookings', 1)
    await db.assertCount('account_transactions', 2)
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
  })
})
