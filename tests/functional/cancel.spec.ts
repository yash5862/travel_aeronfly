import { test } from '@japa/runner'
import Account from '#models/account'
import FlightBooking from '#models/flight_booking'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import FlightCancelService from '#services/flights/flight_cancel_service'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  cancelUnassigned,
  cancellationChargesSuccess,
  cancellationStatusConfirmed,
  cancellationStatusWithoutRefund,
  fareQuoteSuccess,
  fareRuleSuccess,
  searchSuccess,
  ticketSuccess,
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

function abortCall() {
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

async function checkoutTicketed(client: any, email: string) {
  setAeronflyTransport({
    async post(url) {
      if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
      if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
      if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
      if (url.endsWith('/ticket')) return { status: 200, body: ticketSuccess }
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
  return { login, booking }
}

test.group('Cancel and refund', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    return () => blockAeronflyTransportForTests()
  })

  test('stores cancellation charges in paise and does not credit the wallet', async ({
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
      idempotencyKey: 'open-cancel-charges',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    const called: Array<{ url: string; body: Record<string, unknown> }> = []
    setAeronflyTransport({
      async post(url, _headers, body) {
        called.push({ url, body })
        if (url.endsWith('/cancellation_charges')) {
          return { status: 200, body: cancellationChargesSuccess }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    const page = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('bookings/show')
    page.assertTextIncludes('canCancel')

    await client
      .post(`/bookings/${booking.id}/cancellation-charges`)
      .withSession(login.session())
      .redirects(0)

    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      cancellation_charges_paise: 150_000,
      quoted_refund_paise: 635_200,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-cancel-refund:${booking.checkoutReferenceId}`,
    })
    assert.equal(called.length, 1)
    assert.isTrue(called[0]?.url.endsWith('/cancellation_charges'))
    assert.equal(called[0]?.body.client_referenceId, booking.checkoutReferenceId)
    assert.equal(called[0]?.body.booking_id, 1995801)
    assert.equal(called[0]?.body.request_type, 'full_cancellation')
    await db.assertHas('aeronfly_api_logs', { endpoint: 'cancellation_charges' })
  })

  test('keeps Unassigned cancel pending and does not refund', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-cancel-unassigned',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    const called: Array<{ url: string; body: Record<string, unknown> }> = []
    setAeronflyTransport({
      async post(url, _headers, body) {
        called.push({ url, body })
        if (url.endsWith('/cancel')) return { status: 200, body: cancelUnassigned }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client
      .post(`/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
      .redirects(0)

    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.cancelPending,
      cancel_request_id: 'CXL1995801',
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-cancel-refund:${booking.checkoutReferenceId}`,
    })
    assert.equal(called[0]?.body.client_referenceId, booking.checkoutReferenceId)
    assert.equal(called[0]?.body.request_type, 'full_cancellation')
    await db.assertHas('aeronfly_api_logs', { endpoint: 'cancel' })

    const pendingPage = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(login.session())
    )
    pendingPage.assertTextIncludes('cancel_pending')
    pendingPage.assertTextIncludes('canPollCancel')
  })

  test('keeps cancel pending when status has no refund_amount', async ({ client, db, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-cancel-norefund',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancel')) return { status: 200, body: cancelUnassigned }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    await client
      .post(`/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
      .redirects(0)

    const called: Array<{ url: string; body: Record<string, unknown> }> = []
    setAeronflyTransport({
      async post(url, _headers, body) {
        called.push({ url, body })
        if (url.endsWith('/cancellation_status')) {
          return { status: 200, body: cancellationStatusWithoutRefund }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client
      .post(`/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)

    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.cancelPending,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-cancel-refund:${booking.checkoutReferenceId}`,
    })
    assert.equal(called[0]?.body.client_referenceId, booking.checkoutReferenceId)
    assert.equal(called[0]?.body.request_id, 'CXL1995801')
    await db.assertHas('aeronfly_api_logs', { endpoint: 'cancellation_status' })
  })

  test('credits a confirmed refund capped at the original debit and marks cancelled', async ({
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
      idempotencyKey: 'open-cancel-refund',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancel')) return { status: 200, body: cancelUnassigned }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    await client
      .post(`/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
      .redirects(0)

    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancellation_status')) {
          return { status: 200, body: cancellationStatusConfirmed }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client
      .post(`/bookings/${booking.id}/cancel-status`)
      .withSession(login.session())
      .redirects(0)

    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.cancelled,
      confirmed_refund_paise: 785_200,
    })
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
    await db.assertHas('account_transactions', {
      idempotency_key: `travel-cancel-refund:${booking.checkoutReferenceId}`,
      channel: 'travel',
      type: 'refund',
      amount: 785_200,
    })
  })

  test('does not refund when cancel times out before acceptance', async ({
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
      idempotencyKey: 'open-cancel-timeout',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancel')) abortCall()
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client
      .post(`/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
      .redirects(0)

    const updated = await FlightBooking.findOrFail(booking.id)
    await db.assertHas('flight_bookings', { id: booking.id, status: FlightBookingStatus.ticketed })
    assert.isNotNull(updated.errorMessage)
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)
    await db.assertMissing('account_transactions', {
      idempotency_key: `travel-cancel-refund:${booking.checkoutReferenceId}`,
    })
  })

  test('denies cancel without booking permissions', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-cancel-deny',
      channel: AccountTransactionChannel.admin,
    })
    const { booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    await createUserWithRole({ email: 'kyc@latrixworld.in', roleSlug: 'kyc_manager' })
    const login = await signIn(client, 'kyc@latrixworld.in')

    const response = await asBrowserPage(
      client
        .post(`/bookings/${booking.id}/cancel`)
        .withSession(login.session())
        .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
        .redirects(0)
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
      idempotencyKey: 'open-cancel-other',
      channel: AccountTransactionChannel.admin,
    })
    const { booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    await createUserWithRole({ email: 'other@latrixworld.in', roleSlug: 'retailer' })
    const otherLogin = await signIn(client, 'other@latrixworld.in')

    const charges = await asBrowserPage(
      client.post(`/bookings/${booking.id}/cancellation-charges`).withSession(otherLogin.session())
    )
    charges.assertStatus(404)
    charges.assertTextIncludes('errors/not_found')

    const cancel = await asBrowserPage(
      client
        .post(`/bookings/${booking.id}/cancel`)
        .withSession(otherLogin.session())
        .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
    )
    cancel.assertStatus(404)
    cancel.assertTextIncludes('errors/not_found')
  })

  test('lets staff poll cancel pending and refunds only after a confirmed amount', async ({
    client,
    db,
    assert,
  }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-cancel-staff',
      channel: AccountTransactionChannel.admin,
    })
    const { login, booking } = await checkoutTicketed(client, 'retailer@latrixworld.in')
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancel')) return { status: 200, body: cancelUnassigned }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    await client
      .post(`/bookings/${booking.id}/cancel`)
      .withSession(login.session())
      .form({ reason: 'Change of plan', remarks: 'Retailer requested full cancel' })
      .redirects(0)

    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(adminLogin.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('canPollCancel')

    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancellation_status')) {
          return { status: 200, body: cancellationStatusWithoutRefund }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    await client
      .post(`/bookings/${booking.id}/cancel-status`)
      .withSession(adminLogin.session())
      .redirects(0)
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.cancelPending,
    })

    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/cancellation_status')) {
          return { status: 200, body: cancellationStatusConfirmed }
        }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    const summary = await new FlightCancelService().pollAllCancelPending()
    assert.equal(summary.cancelled, 1)
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.cancelled,
    })
    const account = await Account.findByOrFail('user_id', retailer.id)
    assert.equal(coerceWalletPaise(account.balance), 1_000_000)
  })
})
