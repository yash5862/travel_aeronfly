import { test } from '@japa/runner'
import AeronflyApiLog from '#models/aeronfly_api_log'
import SystemSetting from '#models/system_setting'
import { SystemSettingKeys } from '#constants/system/system_setting_keys'
import { saveAeronflyRelaySettings } from '#helpers/aeronfly/relay'
import { saveAeronflySlotCredentials } from '#helpers/aeronfly/credentials'
import { AERONFLY_UAT_FLIGHT_BASE } from '#helpers/aeronfly/host'
import {
  blockAeronflyTransportForTests,
  setAeronflyDirectTransport,
} from '#services/aeronfly/transport'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

const SEARCH_URL = `${AERONFLY_UAT_FLIGHT_BASE}/search`

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('AeronFly relay', (group) => {
  group.each.setup(async () => {
    await seedRoles()
    return () => blockAeronflyTransportForTests()
  })

  test('rejects a disabled relay, a bad secret, and a foreign url', async ({ client, assert }) => {
    const disabled = await client.post('/api/dev/aeronfly-relay/forward').json({
      method: 'POST',
      url: SEARCH_URL,
      body: { origin: 'STV' },
    })
    disabled.assertStatus(503)

    await saveAeronflyRelaySettings({ enabled: true, host: '', secret: 'relay-secret-value' })
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'relay-client',
      clientSecret: 'relay-vendor-secret',
    })

    const badSecret = await client
      .post('/api/dev/aeronfly-relay/forward')
      .header('X-Aeronfly-Relay-Secret', 'wrong-secret')
      .json({ method: 'POST', url: SEARCH_URL, body: {} })
    badSecret.assertStatus(401)
    assert.notInclude(JSON.stringify(badSecret.body()), 'relay-secret-value')
    assert.notInclude(JSON.stringify(badSecret.body()), 'relay-vendor-secret')

    const foreign = await client
      .post('/api/dev/aeronfly-relay/forward')
      .header('X-Aeronfly-Relay-Secret', 'relay-secret-value')
      .json({ method: 'POST', url: 'https://evil.example/search', body: {} })
    foreign.assertStatus(400)
  })

  test('forwards an allowed url with host credentials and redacts secrets', async ({
    client,
    assert,
  }) => {
    await saveAeronflyRelaySettings({ enabled: true, host: '', secret: 'relay-secret-value' })
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'relay-client',
      clientSecret: 'relay-vendor-secret',
    })

    let seenHeaders: Record<string, string> | null = null
    setAeronflyDirectTransport({
      async post(_url, headers) {
        seenHeaders = headers
        return {
          status: 400,
          body: { error: { code: 'INVALID_IP_REQUEST', description: 'IP is not whitelisted.' } },
        }
      },
    })

    const response = await client
      .post('/api/dev/aeronfly-relay/forward')
      .header('X-Aeronfly-Relay-Secret', 'relay-secret-value')
      .json({
        method: 'POST',
        url: SEARCH_URL,
        body: { 'client_referenceId': 'LTXTEST', 'client-secret': 'caller-secret' },
      })

    response.assertStatus(400)
    response.assertBodyContains({
      error: { code: 'INVALID_IP_REQUEST', description: 'IP is not whitelisted.' },
    })
    assert.equal(seenHeaders?.['client-Id'], 'relay-client')
    assert.equal(seenHeaders?.['client-secret'], 'relay-vendor-secret')

    const log = await AeronflyApiLog.query().where('endpoint', 'relay_forward').firstOrFail()
    const stored = JSON.stringify(log.requestPayload) + JSON.stringify(log.responsePayload)
    assert.notInclude(stored, 'relay-secret-value')
    assert.notInclude(stored, 'relay-vendor-secret')
    assert.notInclude(stored, 'caller-secret')
    assert.include(stored, '[redacted]')
  })

  test('refuses to forward when this host is a relay client', async ({ client }) => {
    await saveAeronflyRelaySettings({
      enabled: true,
      host: 'https://staging.example.com',
      secret: 'relay-secret-value',
    })

    const response = await client
      .post('/api/dev/aeronfly-relay/forward')
      .header('X-Aeronfly-Relay-Secret', 'relay-secret-value')
      .json({ method: 'POST', url: SEARCH_URL, body: {} })
    response.assertStatus(503)
  })

  test('lets an admin save relay settings without leaking the secret', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')

    const denied = await client
      .get('/admin/system-settings/aeronfly')
      .withSession(retailerLogin.session())
      .redirects(0)
    denied.assertStatus(403)

    const save = await client
      .put('/admin/system-settings/aeronfly/relay')
      .withSession(adminLogin.session())
      .form({
        relayEnabled: 'true',
        relayHost: 'https://staging.example.com',
        relaySecret: 'relay-secret-value',
      })
      .redirects(0)
    save.assertStatus(302)

    const page = await asBrowserPage(
      client.get('/admin/system-settings/aeronfly').withSession(adminLogin.session())
    )
    page.assertStatus(200)
    page.assertTextIncludes('admin/system_settings/aeronfly')
    page.assertTextIncludes('secretConfigured')
    page.assertTextIncludes('clientEnabled')
    assert.notInclude(page.text(), 'relay-secret-value')

    const stored = await SystemSetting.findByOrFail(
      'key',
      SystemSettingKeys.aeronflyRelaySecretEncrypted
    )
    assert.notEqual(stored.value, 'relay-secret-value')
    assert.notInclude(stored.value, 'relay-secret-value')
  })
})
