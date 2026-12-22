import { test } from '@japa/runner'
import AeronflyApiLog from '#models/aeronfly_api_log'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { fareQuoteSuccess, fareRuleSuccess, searchSuccess } from '../fixtures/aeronfly.js'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Flights', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    setAeronflyTransport({
      async post(url) {
        if (url.endsWith('/search')) return { status: 200, body: searchSuccess }
        if (url.endsWith('/fare_rule')) return { status: 200, body: fareRuleSuccess }
        if (url.endsWith('/fare_quote')) return { status: 200, body: fareQuoteSuccess }
        return { status: 404, body: { message: 'unexpected path' } }
      },
    })
    return () => blockAeronflyTransportForTests()
  })

  test('redirects a guest away from search', async ({ client }) => {
    const response = await client.get('/flights').redirects(0)
    response.assertStatus(302)
    response.assertHeader('location', '/login')
  })

  test('lets a retailer open search', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(client.get('/flights').withSession(login.session()))
    response.assertStatus(200)
    response.assertTextIncludes('flights/search')
  })

  test('denies an admin without flight use', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/flights').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('rejects an invalid airport code', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await client
      .post('/flights/search')
      .withSession(login.session())
      .form({
        journeyType: 'oneway',
        origin: 'DELHI',
        destination: 'BOM',
        departureDate: '2026-12-13',
        adults: 1,
        children: 0,
        infants: 0,
        cabinClass: 'economy',
      })
      .redirects(0)

    response.assertStatus(302)
    response.assertFlashMessage('inputErrorsBag', {
      origin: ['The origin field must be 3 characters long'],
    })
  })

  test('stores a search, quote, and redacted audit rows', async ({ client, db, assert }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const searchResponse = await client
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

    searchResponse.assertStatus(302)
    const search = await FlightSearch.firstOrFail()
    await db.assertHas('flight_searches', { id: search.id, status: 'completed' })
    assert.equal(search.resultsJson?.[0]?.totalPaise, 711600)

    const quoteResponse = await client
      .post(`/flights/searches/${search.id}/quote`)
      .withSession(login.session())
      .form({ token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW' })
      .redirects(0)

    quoteResponse.assertStatus(302)
    const quote = await FlightQuote.firstOrFail()
    await db.assertHas('flight_quotes', { id: quote.id, quoted_paise: 785200, price_changed: true })

    const logs = await AeronflyApiLog.query().orderBy('id', 'asc')
    assert.equal(logs.length, 3)
    assert.equal(logs[0]?.endpoint, 'search')
    assert.notInclude(JSON.stringify(logs[0]?.requestPayload), 'test-secret')
  })

  test('lets an admin open the flight API log', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/audit/flight-api-logs').withSession(login.session())
    )
    response.assertStatus(200)
    response.assertTextIncludes('audit/flight_api_logs')
  })

  test('denies a retailer the flight API log', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/audit/flight-api-logs').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('hides another retailer search behind not found', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    await createUserWithRole({ email: 'other@latrixworld.in', roleSlug: 'retailer' })
    const ownerLogin = await signIn(client, 'retailer@latrixworld.in')

    await client
      .post('/flights/search')
      .withSession(ownerLogin.session())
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
    const otherLogin = await signIn(client, 'other@latrixworld.in')
    const response = await asBrowserPage(
      client.get(`/flights/searches/${search.id}`).withSession(otherLogin.session())
    )
    response.assertStatus(404)
    response.assertTextIncludes('errors/not_found')
  })

  test('renders not found for a missing quote', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/flights/quotes/999').withSession(login.session())
    )
    response.assertStatus(404)
    response.assertTextIncludes('errors/not_found')
  })
})

test.group('Flights live host lock', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    blockAeronflyTransportForTests()
  })

  test('records a failed search when the test transport blocks the vendor', async ({
    client,
    db,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const response = await client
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

    response.assertStatus(302)
    const search = await FlightSearch.firstOrFail()
    await db.assertHas('flight_searches', { id: search.id, status: 'failed' })
    assert.include(search.errorMessage ?? '', 'Live AeronFly calls are forbidden in tests.')
  })
})
