import { test } from '@japa/runner'
import ActivityLog from '#models/activity_log'
import SystemSetting from '#models/system_setting'
import { SystemSettingKeys } from '#constants/system/system_setting_keys'
import { resolveAeronflyCredentials } from '#helpers/aeronfly/credentials'
import { blockAeronflyTransportForTests, setAeronflyTransport } from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { searchSuccess } from '../fixtures/aeronfly.js'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

function assertNoSecrets(assert: any, text: string, extras: string[] = []) {
  assert.notInclude(text, 'saved-secret')
  assert.notInclude(text, 'saved-client')
  assert.notInclude(text, 'kept-secret')
  assert.notInclude(text, 'AERONFLY_CLIENT_SECRET')
  assert.notInclude(text, 'test-secret')
  for (const extra of extras) {
    assert.notInclude(text, extra)
  }
}

test.group('AeronFly settings', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    return () => blockAeronflyTransportForTests()
  })

  test('lets an admin save UAT credentials without leaking secrets', async ({ client, assert }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const save = await client
      .put('/admin/system-settings/aeronfly')
      .withSession(login.session())
      .form({ slot: 'uat', clientId: 'saved-client', clientSecret: 'saved-secret' })
      .redirects(0)
    save.assertStatus(302)

    const page = await asBrowserPage(
      client.get('/admin/system-settings/aeronfly').withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('admin/system_settings/aeronfly')
    page.assertTextIncludes('••••••••••••')
    assertNoSecrets(assert, page.text())

    const stored = await SystemSetting.findByOrFail(
      'key',
      SystemSettingKeys.aeronflyUatClientSecretEncrypted
    )
    assert.notInclude(page.text(), stored.value)

    const logs = await ActivityLog.query().where('action', 'system_settings_update')
    const metaText = JSON.stringify(logs.map((row) => row.meta))
    assertNoSecrets(assert, metaText, [stored.value])
  })

  test('keeps the stored secret when a later save leaves the secret blank', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')

    await client
      .put('/admin/system-settings/aeronfly')
      .withSession(adminLogin.session())
      .form({ slot: 'uat', clientId: 'saved-client', clientSecret: 'kept-secret' })
      .redirects(0)

    await client
      .put('/admin/system-settings/aeronfly')
      .withSession(adminLogin.session())
      .form({ slot: 'uat', clientId: '', clientSecret: '' })
      .redirects(0)

    const resolved = await resolveAeronflyCredentials('uat')
    assert.equal(resolved.clientSecret, 'kept-secret')

    const seen: Array<Record<string, string>> = []
    setAeronflyTransport({
      async post(_url, headers) {
        seen.push(headers)
        return { status: 200, body: searchSuccess }
      },
    })

    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')
    await client
      .post('/flights/search')
      .withSession(retailerLogin.session())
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

    assert.isAbove(seen.length, 0)
    assert.isTrue(Boolean(seen[0]?.['client-secret']))
    const logs = await ActivityLog.all()
    assertNoSecrets(assert, JSON.stringify(logs.map((row) => row.meta)))
  })

  test('forbids a retailer from saving credentials', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client
        .put('/admin/system-settings/aeronfly')
        .withSession(login.session())
        .form({ slot: 'uat', clientId: 'saved-client', clientSecret: 'saved-secret' })
        .redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('lets a view-only settings user open the page and blocks save', async ({ client }) => {
    const admin = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await admin.denyPermission('admin:systemSettings.update')
    const login = await signIn(client, 'admin@latrixworld.in')

    const page = await asBrowserPage(
      client.get('/admin/system-settings/aeronfly').withSession(login.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('canUpdate')

    const save = await asBrowserPage(
      client
        .put('/admin/system-settings/aeronfly')
        .withSession(login.session())
        .form({ slot: 'uat', clientId: 'saved-client', clientSecret: 'saved-secret' })
        .redirects(0)
    )
    save.assertStatus(302)
    save.assertHeader('location', '/forbidden')
  })

  test('rejects production as the active environment while the lock is on', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')

    const save = await client
      .put('/admin/system-settings/aeronfly')
      .withSession(adminLogin.session())
      .form({ activeEnvironment: 'production' })
      .redirects(0)
    save.assertStatus(302)

    const stored = await SystemSetting.findBy('key', SystemSettingKeys.aeronflyActiveEnvironment)
    assert.notEqual(stored?.value, 'production')

    const seen: string[] = []
    setAeronflyTransport({
      async post(url) {
        seen.push(url)
        return { status: 200, body: searchSuccess }
      },
    })

    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')
    await client
      .post('/flights/search')
      .withSession(retailerLogin.session())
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

    assert.isFalse(seen.some((url) => url.includes('api.aeronfly.travel')))
  })

  test('does not enable production calls after saving production credentials', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')

    await client
      .put('/admin/system-settings/aeronfly')
      .withSession(adminLogin.session())
      .form({
        slot: 'production',
        clientId: 'prod-client',
        clientSecret: 'prod-secret',
      })
      .redirects(0)

    const storedEnv = await SystemSetting.findBy('key', SystemSettingKeys.aeronflyActiveEnvironment)
    assert.notEqual(storedEnv?.value, 'production')

    const seen: string[] = []
    setAeronflyTransport({
      async post(url) {
        seen.push(url)
        return { status: 200, body: searchSuccess }
      },
    })

    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')
    await client
      .post('/flights/search')
      .withSession(retailerLogin.session())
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

    assert.isFalse(seen.some((url) => url.includes('api.aeronfly.travel')))
    const page = await asBrowserPage(
      client.get('/admin/system-settings/aeronfly').withSession(adminLogin.session())
    )
    assert.notInclude(page.text(), 'prod-secret')
    assert.notInclude(page.text(), 'prod-client')
  })
})
