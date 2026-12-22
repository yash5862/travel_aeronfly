import { test } from '@japa/runner'
import BusSearch from '#models/bus_search'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { hotelLocations } from '../fixtures/travel_products.js'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Booking search suggestions', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    setAeronflyTransport({
      async get(url) {
        if (url.includes('/hotel/locations')) return { status: 200, body: hotelLocations }
        return { status: 404, body: { message: 'unexpected get' } }
      },
      async post() {
        return { status: 404, body: { message: 'unexpected post' } }
      },
    })
    return () => blockAeronflyTransportForTests()
  })

  test('lets a retailer load airport suggestions', async ({ client, assert }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await client
      .get('/flights/airports.json')
      .qs({ q: 'mumbai' })
      .header('Accept', 'application/json')
      .withSession(login.session())

    response.assertStatus(200)
    const body = response.body() as { airports: { iata: string; city: string }[] }
    assert.equal(body.airports[0]?.iata, 'BOM')
    assert.equal(body.airports[0]?.city, 'Mumbai')
    assert.notInclude(JSON.stringify(body), 'client-secret')
  })

  test('redirects a guest away from suggestion routes', async ({ client }) => {
    for (const path of ['/flights/airports.json', '/hotels/locations.json', '/buses/cities.json']) {
      const response = await client.get(path).header('Accept', 'application/json').redirects(0)
      response.assertStatus(302)
      response.assertHeader('location', '/login')
    }
  })

  test('denies suggestion routes without the product use key', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    for (const path of [
      '/flights/airports.json',
      '/hotels/locations.json?q=mumbai',
      '/buses/cities.json',
    ]) {
      const response = await client
        .get(path)
        .header('Accept', 'application/json')
        .withSession(login.session())
        .redirects(0)
      response.assertStatus(403)
    }
  })

  test('lets a retailer load hotel location suggestions from the fake vendor', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await client
      .get('/hotels/locations.json')
      .qs({ q: 'mumbai' })
      .header('Accept', 'application/json')
      .withSession(login.session())

    response.assertStatus(200)
    const body = response.body() as { locations: { id: string; name: string; type: string }[] }
    assert.equal(body.locations[0]?.id, '221688')
    assert.equal(body.locations[0]?.name, 'Mumbai')
    assert.equal(body.locations[0]?.type, 'city')
    assert.notInclude(JSON.stringify(body), 'client-secret')
  })

  test('rejects a short hotel location query', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await client
      .get('/hotels/locations.json')
      .qs({ q: 'm' })
      .header('Accept', 'application/json')
      .withSession(login.session())
      .redirects(0)

    response.assertStatus(422)
  })

  test('suggests only typed or own bus city ids', async ({ client, assert }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const other = await createUserWithRole({
      email: 'other-retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await BusSearch.create({
      userId: retailer.id,
      clientReferenceId: 'BUS-OWN-1',
      originId: '12',
      destinationId: '34',
      departureDate: '2026-12-20',
      currency: 'INR',
      status: 'completed',
    })
    await BusSearch.create({
      userId: other.id,
      clientReferenceId: 'BUS-OTHER-1',
      originId: '99',
      destinationId: '88',
      departureDate: '2026-12-20',
      currency: 'INR',
      status: 'completed',
    })

    const login = await signIn(client, 'retailer@latrixworld.in')
    const own = await client
      .get('/buses/cities.json')
      .header('Accept', 'application/json')
      .withSession(login.session())
    own.assertStatus(200)
    const ownIds = ((own.body() as { cities: { id: string }[] }).cities ?? []).map(
      (city) => city.id
    )
    assert.includeMembers(ownIds, ['12', '34'])
    assert.notInclude(ownIds, '99')
    assert.notInclude(ownIds, '88')
    assert.notInclude(JSON.stringify(own.body()), 'client-secret')

    const typed = await client
      .get('/buses/cities.json')
      .qs({ q: '56' })
      .header('Accept', 'application/json')
      .withSession(login.session())
    typed.assertStatus(200)
    const typedIds = ((typed.body() as { cities: { id: string }[] }).cities ?? []).map(
      (city) => city.id
    )
    assert.deepEqual(typedIds, ['56'])

    const named = await client
      .get('/buses/cities.json')
      .qs({ q: 'mumbai' })
      .header('Accept', 'application/json')
      .withSession(login.session())
    named.assertStatus(200)
    const namedIds = ((named.body() as { cities: { id: string }[] }).cities ?? []).map(
      (city) => city.id
    )
    assert.deepEqual(namedIds, [])
  })

  test('renders the booking search widgets', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const flights = await asBrowserPage(client.get('/flights').withSession(login.session()))
    flights.assertStatus(200)
    flights.assertTextIncludes('flights/search')
    flights.assertTextIncludes('departureDate')

    const hotels = await asBrowserPage(client.get('/hotels').withSession(login.session()))
    hotels.assertStatus(200)
    hotels.assertTextIncludes('hotels/search')
    hotels.assertTextIncludes('checkinDate')

    const buses = await asBrowserPage(client.get('/buses').withSession(login.session()))
    buses.assertStatus(200)
    buses.assertTextIncludes('buses/search')
    buses.assertTextIncludes('departureDate')
  })
})
