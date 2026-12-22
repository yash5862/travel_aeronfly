import { test } from '@japa/runner'
import Role from '#models/role'
import { applyPermissionRoleGrants } from '#helpers/system/apply_permission_role_grants'
import { asBrowserPage, createFlightBooking, createUserWithRole, seedRoles } from '#tests/helpers'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Flight reports', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('lets a retailer view only their own bookings', async ({ client, assert }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const other = await createUserWithRole({
      email: 'other-retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await createFlightBooking({
      userId: retailer.id,
      checkoutReferenceId: 'TKT-OWN-1',
      amountPaise: 711600,
    })
    await createFlightBooking({
      userId: other.id,
      checkoutReferenceId: 'TKT-OTHER-1',
      origin: 'BOM',
      destination: 'DEL',
    })

    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/reports/flights').withSession(login.session())
    )
    response.assertStatus(200)
    response.assertTextIncludes('reports/flights')
    response.assertTextIncludes('TKT-OWN-1')
    response.assertTextIncludes('₹7,116.00')
    assert.notInclude(response.text(), 'TKT-OTHER-1')
  })

  test('lets staff with report view see every booking', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createFlightBooking({
      userId: retailer.id,
      checkoutReferenceId: 'TKT-STAFF-1',
    })

    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/reports/flights').withSession(login.session())
    )
    response.assertStatus(200)
    response.assertTextIncludes('TKT-STAFF-1')
  })

  test('forbids kyc manager without report.flight.view', async ({ client }) => {
    await createUserWithRole({ email: 'kyc@latrixworld.in', roleSlug: 'kyc_manager' })
    const login = await signIn(client, 'kyc@latrixworld.in')

    const response = await asBrowserPage(
      client.get('/reports/flights').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('forbids a retailer from exporting', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const response = await client
      .get('/reports/flights/export')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .redirects(0)

    response.assertStatus(403)
  })

  test('lets a distributor export csv in rupees', async ({ client }) => {
    const distributor = await createUserWithRole({
      email: 'distributor@latrixworld.in',
      roleSlug: 'distributor',
    })
    await createFlightBooking({
      userId: distributor.id,
      checkoutReferenceId: 'TKT-DIST-1',
      amountPaise: 250050,
      pnr: 'PNR99',
    })

    const login = await signIn(client, 'distributor@latrixworld.in')
    const response = await client.get('/reports/flights/export').withSession(login.session())
    response.assertStatus(200)
    response.assertHeader('content-type', 'text/csv; charset=utf-8')
    response.assertTextIncludes('reference,route,status,amount,pnr,createdAt')
    response.assertTextIncludes('TKT-DIST-1,DEL-BOM,ticketed,2500.50,PNR99')
  })

  test('lets a finance manager export csv', async ({ client }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await createUserWithRole({
      email: 'finance@latrixworld.in',
      roleSlug: 'finance_manager',
    })
    await createFlightBooking({
      userId: retailer.id,
      checkoutReferenceId: 'TKT-FIN-1',
    })

    const login = await signIn(client, 'finance@latrixworld.in')
    const response = await client.get('/reports/flights/export').withSession(login.session())
    response.assertStatus(200)
    response.assertTextIncludes('TKT-FIN-1')
  })

  test('filters by status and reference', async ({ client, assert }) => {
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await createFlightBooking({
      userId: retailer.id,
      checkoutReferenceId: 'TKT-FILTER-KEEP',
      status: 'ticketed',
    })
    await createFlightBooking({
      userId: retailer.id,
      checkoutReferenceId: 'TKT-FILTER-DROP',
      status: 'failed',
    })

    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client
        .get('/reports/flights')
        .qs({ status: 'ticketed', reference: 'KEEP' })
        .withSession(login.session())
    )
    response.assertStatus(200)
    response.assertTextIncludes('TKT-FILTER-KEEP')
    assert.notInclude(response.text(), 'TKT-FILTER-DROP')
  })
})

test.group('Deploy sync grants', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('grants missing report keys and does not restore service.flight', async ({ assert }) => {
    const retailer = await Role.findByOrFail('slug', 'retailer')
    await retailer.revokePermission('report.flight.view')
    await retailer.revokePermission('report.hotel.view')
    await retailer.revokePermission('service.flight')
    await retailer.revokePermission('service.hotel')

    const dryRun = await applyPermissionRoleGrants({ dryRun: true })
    await retailer.refresh()
    assert.notInclude(retailer.permissions, 'report.flight.view')
    assert.isTrue(
      dryRun.some((row) => row.permission === 'report.flight.view' && row.status === 'granted')
    )

    await applyPermissionRoleGrants()
    await retailer.refresh()
    assert.include(retailer.permissions, 'report.flight.view')
    assert.include(retailer.permissions, 'report.hotel.view')
    assert.notInclude(retailer.permissions, 'service.flight')
    assert.notInclude(retailer.permissions, 'service.hotel')
    assert.notInclude(retailer.permissions, 'report.flight.export')
  })
})
