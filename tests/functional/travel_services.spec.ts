import { test } from '@japa/runner'
import FlightBooking from '#models/flight_booking'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { setTravelServiceEnabled } from '#helpers/travel/service_availability'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import {
  bookSuccess,
  fareQuoteNonLcc,
  fareQuoteSuccess,
  fareRuleSuccess,
  fetchBookingsSuccess,
  searchSuccess,
} from '../fixtures/aeronfly.js'
import {
  busSearchSuccess,
  hotelSearchSuccess,
  insuranceSearchSuccess,
  transferSearchSuccess,
} from '../fixtures/travel_products.js'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

const flightSearchForm = {
  journeyType: 'oneway',
  origin: 'DEL',
  destination: 'BOM',
  departureDate: '2026-12-13',
  adults: 1,
  children: 0,
  infants: 0,
  cabinClass: 'economy',
}

test.group('Travel service switches', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    return () => blockAeronflyTransportForTests()
  })

  test('rejects turning a service off without a reason', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await client
      .put('/admin/system-settings/travel-services/flight')
      .withSession(login.session())
      .form({ enabled: false })
      .redirects(0)
    response.assertStatus(302)
    response.assertFlashMessage('error', 'A reason is required to turn a travel service off.')
  })

  test('forbids a retailer from toggling a travel service', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client
        .put('/admin/system-settings/travel-services/flight')
        .withSession(login.session())
        .form({ enabled: false, disabledReason: 'Supplier downtime' })
        .redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('lets a view-only settings user open travel services and blocks save', async ({
    client,
  }) => {
    const admin = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await admin.denyPermission('admin:systemSettings.update')
    const login = await signIn(client, 'admin@latrixworld.in')

    const page = await asBrowserPage(
      client.get('/admin/system-settings/travel-services').withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('admin/system_settings/travel_services')

    const save = await asBrowserPage(
      client
        .put('/admin/system-settings/travel-services/flight')
        .withSession(login.session())
        .form({ enabled: false, disabledReason: 'Supplier downtime' })
        .redirects(0)
    )
    save.assertStatus(302)
    save.assertHeader('location', '/forbidden')
  })

  test('includes the dashboard overview for admin and omits it for retailer', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })

    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const adminDash = await asBrowserPage(
      client.get('/dashboard').withSession(adminLogin.session())
    )
    adminDash.assertStatus(200)
    adminDash.assertTextIncludes('travelServicesOverview')

    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')
    const retailerDash = await asBrowserPage(
      client.get('/dashboard').withSession(retailerLogin.session())
    )
    retailerDash.assertStatus(200)
    assert.notInclude(retailerDash.text(), 'travelServicesOverview')
  })

  test('blocks flight search and checkout when flight is Off', async ({ client, assert }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'retailer@latrixworld.in')
    await setTravelServiceEnabled('flight', false, 'Supplier downtime')

    const called: string[] = []
    setAeronflyTransport({
      async post(url) {
        called.push(url)
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    const search = await client
      .post('/flights/search')
      .withSession(login.session())
      .form(flightSearchForm)
      .redirects(0)
    search.assertStatus(302)
    search.assertFlashMessage('error', 'Flights is unavailable. Supplier downtime')

    const storedSearch = await FlightSearch.create({
      userId: retailer.id,
      clientReferenceId: 'SRC-OFF',
      traceId: 'trace-off',
      journeyType: 'oneway',
      origin: 'DEL',
      destination: 'BOM',
      departureDate: '2026-12-13',
      adults: 1,
      children: 0,
      infants: 0,
      cabinClass: 'economy',
      status: 'searched',
    })
    const quote = await FlightQuote.create({
      flightSearchId: storedSearch.id,
      userId: retailer.id,
      clientReferenceId: 'QTE-OFF',
      traceId: 'trace-off',
      token: 'token-off',
      priceChanged: false,
      isLcc: true,
      passportRequiredAtBook: false,
      passportRequiredAtTicket: false,
      quotedPaise: 711600,
      currency: 'INR',
      status: 'quoted',
    })

    const checkout = await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({
        passengers: [
          {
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
          },
        ],
      })
      .redirects(0)
    checkout.assertStatus(302)
    checkout.assertFlashMessage('error', 'Flights is unavailable. Supplier downtime')
    assert.equal(called.length, 0)
  })

  test('still requires the flight Use key when the service is On', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await retailer.denyPermission('service.flight')
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client
        .post('/flights/search')
        .withSession(login.session())
        .form(flightSearchForm)
        .redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('blocks hotel, bus, transfer, and insurance search and checkout when Off', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const called: string[] = []
    setAeronflyTransport({
      async get(url) {
        called.push(url)
        return { status: 200, body: hotelSearchSuccess }
      },
      async post(url) {
        called.push(url)
        if (url.includes('/hotel/')) return { status: 200, body: hotelSearchSuccess }
        if (url.includes('/bus/')) return { status: 200, body: busSearchSuccess }
        if (url.includes('/transfer/')) return { status: 200, body: transferSearchSuccess }
        if (url.includes('/insurance/')) return { status: 200, body: insuranceSearchSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await setTravelServiceEnabled('hotel', false, 'Supplier downtime')
    const hotelSearch = await client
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
    hotelSearch.assertFlashMessage('error', 'Hotels is unavailable. Supplier downtime')
    const hotelCheckout = await client
      .post('/hotels/searches/1/checkout')
      .withSession(login.session())
      .form({
        title: 'Mr',
        firstName: 'Rahul',
        lastName: 'Verma',
        mobile: '9876543210',
        email: 'rahul.verma@example.com',
        city: 'Mumbai',
        state: 'MH',
        pincode: '400001',
      })
      .redirects(0)
    hotelCheckout.assertFlashMessage('error', 'Hotels is unavailable. Supplier downtime')

    await setTravelServiceEnabled('bus', false, 'Supplier downtime')
    const busSearch = await client
      .post('/buses/search')
      .withSession(login.session())
      .form({ originId: '12', destinationId: '34', departureDate: '2026-12-20' })
      .redirects(0)
    busSearch.assertFlashMessage('error', 'Buses is unavailable. Supplier downtime')
    const busCheckout = await client
      .post('/buses/searches/1/checkout')
      .withSession(login.session())
      .form({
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
      })
      .redirects(0)
    busCheckout.assertFlashMessage('error', 'Buses is unavailable. Supplier downtime')

    await setTravelServiceEnabled('transfer', false, 'Supplier downtime')
    const transferSearch = await client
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
    transferSearch.assertFlashMessage('error', 'Transfers is unavailable. Supplier downtime')
    const transferCheckout = await client
      .post('/transfers/searches/1/checkout')
      .withSession(login.session())
      .form({
        token: '31',
        vehicleId: '41',
        title: 'Mr',
        fname: 'Rahul',
        lname: 'Verma',
        mobile: '9876543210',
      })
      .redirects(0)
    transferCheckout.assertFlashMessage('error', 'Transfers is unavailable. Supplier downtime')

    await setTravelServiceEnabled('insurance', false, 'Supplier downtime')
    const insuranceSearch = await client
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
    insuranceSearch.assertFlashMessage('error', 'Insurance is unavailable. Supplier downtime')
    const insuranceCheckout = await client
      .post('/insurance/searches/1/checkout')
      .withSession(login.session())
      .form({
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
      })
      .redirects(0)
    insuranceCheckout.assertFlashMessage('error', 'Insurance is unavailable. Supplier downtime')
    assert.equal(called.length, 0)
  })

  test('keeps reconcile open for an awaiting booking while flight is Off', async ({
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
      idempotencyKey: 'open-off-reconcile',
      channel: AccountTransactionChannel.admin,
    })

    const login = await signIn(client, 'retailer@latrixworld.in')
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteNonLcc }
        if (url.endsWith('/book')) return { status: 200, body: bookSuccess }
        if (url.endsWith('/ticket')) {
          const error = new Error('The operation was aborted.')
          error.name = 'AbortError'
          throw error
        }
        if (url.endsWith('/fetch_bookings')) return { status: 200, body: fetchBookingsSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    await client
      .post('/flights/search')
      .withSession(login.session())
      .form(flightSearchForm)
      .redirects(0)
    const search = await FlightSearch.query().orderBy('id', 'desc').firstOrFail()
    await client
      .post(`/flights/searches/${search.id}/quote`)
      .withSession(login.session())
      .form({ token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW' })
      .redirects(0)
    const quote = await FlightQuote.query().orderBy('id', 'desc').firstOrFail()
    await client
      .post(`/flights/quotes/${quote.id}/checkout`)
      .withSession(login.session())
      .json({
        passengers: [
          {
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
          },
        ],
      })
      .redirects(0)

    const booking = await FlightBooking.query().orderBy('id', 'desc').firstOrFail()
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.awaiting,
    })

    await setTravelServiceEnabled('flight', false, 'Supplier downtime')

    const show = await asBrowserPage(
      client.get(`/bookings/${booking.id}`).withSession(login.session())
    )
    show.assertStatus(200)

    const called: string[] = []
    setAeronflyTransport({
      async post(url) {
        called.push(url)
        if (url.endsWith('/fetch_bookings')) return { status: 200, body: fetchBookingsSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })

    const reconcile = await client
      .post(`/bookings/${booking.id}/reconcile`)
      .withSession(login.session())
      .redirects(0)
    reconcile.assertStatus(302)
    await db.assertHas('flight_bookings', {
      id: booking.id,
      status: FlightBookingStatus.ticketed,
      pnr: '859A5U',
    })
    assert.equal(called.length, 1)
    assert.isTrue(called[0]?.endsWith('/fetch_bookings'))
  })
})
