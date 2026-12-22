import { test } from '@japa/runner'
import {
  assertAeronflyRelayHost,
  buildAeronflyRelayForwardUrl,
  isAeronflyRelayClientEnabled,
  isAeronflyRelayServerEnabled,
  saveAeronflyRelaySettings,
} from '#helpers/aeronfly/relay'
import { assertAeronflyRelayTargetUrl } from '#helpers/aeronfly/relay_url'
import { AERONFLY_UAT_FLIGHT_BASE, AERONFLY_UAT_HOTEL_BASE } from '#helpers/aeronfly/host'

test.group('AeronFly relay helpers', () => {
  test('builds the fixed forward path from a staging origin', ({ assert }) => {
    assert.equal(
      buildAeronflyRelayForwardUrl('https://staging.example.com/'),
      'https://staging.example.com/api/dev/aeronfly-relay/forward'
    )
  })

  test('accepts an https origin and rejects a path or http host', ({ assert }) => {
    assert.equal(
      assertAeronflyRelayHost('https://staging.example.com/'),
      'https://staging.example.com'
    )
    assert.throws(() => assertAeronflyRelayHost('http://staging.example.com'))
    assert.throws(() => assertAeronflyRelayHost('https://staging.example.com/relay'))
  })

  test('allows documented UAT supplier urls and rejects others', ({ assert }) => {
    assert.equal(
      assertAeronflyRelayTargetUrl(`${AERONFLY_UAT_FLIGHT_BASE}/search`),
      `${AERONFLY_UAT_FLIGHT_BASE}/search`
    )
    assert.equal(
      assertAeronflyRelayTargetUrl(`${AERONFLY_UAT_HOTEL_BASE}/locations?query=mumbai`),
      `${AERONFLY_UAT_HOTEL_BASE}/locations?query=mumbai`
    )
    assert.throws(() => assertAeronflyRelayTargetUrl('https://evil.example/search'))
    assert.throws(() =>
      assertAeronflyRelayTargetUrl(
        'https://api.aeronfly.travel/api/serviceapi-prod/api/flight/search'
      )
    )
  })

  test('treats empty host as server mode and a host plus secret as client mode', async ({
    assert,
  }) => {
    await saveAeronflyRelaySettings({
      enabled: true,
      host: '',
      secret: 'relay-secret-value',
    })
    assert.isTrue(await isAeronflyRelayServerEnabled())
    assert.isFalse(await isAeronflyRelayClientEnabled())

    await saveAeronflyRelaySettings({
      enabled: true,
      host: 'https://staging.example.com',
      secret: '',
    })
    assert.isTrue(await isAeronflyRelayClientEnabled())
    assert.isFalse(await isAeronflyRelayServerEnabled())
  })
})
