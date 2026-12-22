import { test } from '@japa/runner'
import {
  AERONFLY_UAT_FLIGHT_BASE,
  AERONFLY_UAT_HOTEL_BASE,
  resolveAeronflyFlightBase,
  resolveAeronflyProductBase,
} from '#helpers/aeronfly/host'
import { redactAeronflyPayload } from '#helpers/aeronfly/redact'

test.group('AeronFly host lock', () => {
  test('allows the documented UAT flight host', ({ assert }) => {
    assert.equal(resolveAeronflyFlightBase({ allowProduction: false }), AERONFLY_UAT_FLIGHT_BASE)
  })

  test('blocks production hosts until production is explicitly allowed', ({ assert }) => {
    assert.throws(() =>
      resolveAeronflyFlightBase({
        baseUrl: 'https://api.aeronfly.travel/api/serviceapi-prod/api/flight',
        allowProduction: false,
      })
    )
  })

  test('blocks the documented production flight base until production is allowed', ({ assert }) => {
    assert.throws(() =>
      resolveAeronflyFlightBase({
        baseUrl: 'https://api.aeronfly.travel/api/serviceapi-prod/api/flight',
        allowProduction: false,
      })
    )
  })

  test('still blocks api.aeronfly.travel', ({ assert }) => {
    assert.throws(() =>
      resolveAeronflyFlightBase({
        baseUrl: 'https://api.aeronfly.travel/api/flight',
        allowProduction: false,
      })
    )
  })

  test('allows the documented UAT hotel host and path', ({ assert }) => {
    assert.equal(
      resolveAeronflyProductBase({ product: 'hotel', allowProduction: false }),
      AERONFLY_UAT_HOTEL_BASE
    )
  })

  test('blocks unpublished hotel production hosts', ({ assert }) => {
    assert.throws(() =>
      resolveAeronflyProductBase({
        product: 'hotel',
        baseUrl: 'https://api.aeronfly.com/api/hotel',
        allowProduction: false,
      })
    )
  })

  test('keeps the documented hotel UAT base when production is allowed without an explicit URL', ({
    assert,
  }) => {
    assert.equal(
      resolveAeronflyProductBase({
        product: 'hotel',
        allowProduction: true,
      }),
      AERONFLY_UAT_HOTEL_BASE
    )
  })

  test('blocks an undocumented hotel path until production is allowed with an explicit URL', ({
    assert,
  }) => {
    assert.throws(() =>
      resolveAeronflyProductBase({
        product: 'hotel',
        baseUrl: 'https://uat.aeronfly.com/api/serviceapi-uat/api/hotel-other',
        allowProduction: false,
      })
    )
  })

  test('redacts client secret from audit payloads', ({ assert }) => {
    assert.deepEqual(redactAeronflyPayload({ 'client-secret': 'secret', 'origin': 'DEL' }), {
      'client-secret': '[redacted]',
      'origin': 'DEL',
    })
  })
})
