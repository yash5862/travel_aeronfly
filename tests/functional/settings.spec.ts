import { test } from '@japa/runner'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

test.group('Settings launch readiness', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('shows Not ready without printing secrets or full supplier URLs', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await client
      .post('/login')
      .form({ login: 'admin@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    const redirect = await asBrowserPage(
      client.get('/admin/settings').withSession(login.session()).redirects(0)
    )
    redirect.assertStatus(302)
    redirect.assertHeader('location', '/admin/system-settings')

    const general = await asBrowserPage(
      client.get('/admin/system-settings').withSession(login.session())
    )
    general.assertStatus(200)
    general.assertTextIncludes('admin/system_settings/edit')
    general.assertTextIncludes('canUpdate')
    general.assertTextIncludes('minimumAccountBalancePaise')
    assert.notInclude(general.text(), 'test-secret')
    assert.notInclude(general.text(), 'AERONFLY_CLIENT_SECRET')
    assert.notInclude(general.text(), '/api/serviceapi')
    assert.notInclude(general.text(), 'paymentServices')
    assert.notInclude(general.text(), 'aeronpay')
    assert.notInclude(general.text(), 'bbps')
    assert.notInclude(general.text(), 'databaseBackups')

    const aeronfly = await asBrowserPage(
      client.get('/admin/system-settings/aeronfly').withSession(login.session())
    )
    aeronfly.assertStatus(200)
    aeronfly.assertTextIncludes('admin/system_settings/aeronfly')
    assert.notInclude(aeronfly.text(), 'test-secret')
    assert.notInclude(aeronfly.text(), 'AERONFLY_CLIENT_SECRET')
    assert.notInclude(aeronfly.text(), 'paymentServices')
    assert.notInclude(aeronfly.text(), 'aeronpay')
    assert.notInclude(aeronfly.text(), 'bbps')

    const travelServices = await asBrowserPage(
      client.get('/admin/system-settings/travel-services').withSession(login.session())
    )
    travelServices.assertStatus(200)
    travelServices.assertTextIncludes('admin/system_settings/travel_services')
    assert.notInclude(travelServices.text(), 'paymentServices')
    assert.notInclude(travelServices.text(), 'aeronpay')
    assert.notInclude(travelServices.text(), 'bbps')

    const launch = await asBrowserPage(
      client.get('/admin/system-settings/launch-readiness').withSession(login.session())
    )
    launch.assertStatus(200)
    launch.assertTextIncludes('admin/system_settings/launch_readiness')
    launch.assertTextIncludes('Not ready')
    assert.notInclude(launch.text(), 'test-secret')
    assert.notInclude(launch.text(), 'AERONFLY_CLIENT_SECRET')
    assert.notInclude(launch.text(), '/api/serviceapi')
  })
})
