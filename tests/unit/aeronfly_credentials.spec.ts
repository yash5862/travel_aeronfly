import { test } from '@japa/runner'
import encryption from '@adonisjs/core/services/encryption'
import SystemSetting from '#models/system_setting'
import { SystemSettingKeys } from '#constants/system/system_setting_keys'
import {
  getActiveAeronflyEnvironment,
  resolveAeronflyCredentials,
  saveAeronflySlotCredentials,
} from '#helpers/aeronfly/credentials'
import { resolveActiveAeronflyFlightBase } from '#helpers/aeronfly/active_host'
import { AERONFLY_UAT_FLIGHT_BASE } from '#helpers/aeronfly/host'
import { currentLaunchReadiness } from '#helpers/launch/current_readiness'

test.group('AeronFly credential resolver', () => {
  test('prefers encrypted DB values over env', async ({ assert }) => {
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'db-client',
      clientSecret: 'db-secret',
    })

    const resolved = await resolveAeronflyCredentials('uat')
    assert.equal(resolved.clientId, 'db-client')
    assert.equal(resolved.clientSecret, 'db-secret')
    assert.isTrue(resolved.hasClientId)
    assert.isTrue(resolved.hasClientSecret)
  })

  test('falls back to env when the DB slot is empty', async ({ assert }) => {
    const fromEnv = await resolveAeronflyCredentials('uat')
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'db-client',
      clientSecret: 'db-secret',
    })
    const fromDb = await resolveAeronflyCredentials('uat')
    assert.equal(fromDb.clientId, 'db-client')
    assert.equal(fromDb.clientSecret, 'db-secret')

    await SystemSetting.query()
      .whereIn('key', [
        SystemSettingKeys.aeronflyUatClientIdEncrypted,
        SystemSettingKeys.aeronflyUatClientSecretEncrypted,
      ])
      .delete()

    const restored = await resolveAeronflyCredentials('uat')
    assert.equal(restored.hasClientId, fromEnv.hasClientId)
    assert.equal(restored.hasClientSecret, fromEnv.hasClientSecret)
    assert.notEqual(restored.clientId, 'db-client')
    assert.notEqual(restored.clientSecret, 'db-secret')
  })

  test('keeps an empty production slot missing', async ({ assert }) => {
    const resolved = await resolveAeronflyCredentials('production')
    assert.equal(resolved.clientId, '')
    assert.equal(resolved.clientSecret, '')
    assert.isFalse(resolved.hasClientId)
    assert.isFalse(resolved.hasClientSecret)
  })

  test('fails closed on decrypt failure without exposing the stored value', async ({ assert }) => {
    await SystemSetting.updateOrCreate(
      { key: SystemSettingKeys.aeronflyUatClientSecretEncrypted },
      { value: 'not-valid-ciphertext' }
    )

    const resolved = await resolveAeronflyCredentials('uat')
    assert.equal(resolved.clientSecret, '')
    assert.isFalse(resolved.hasClientSecret)
    assert.notInclude(JSON.stringify(resolved), 'not-valid-ciphertext')
  })

  test('defaults the active environment to uat', async ({ assert }) => {
    assert.equal(await getActiveAeronflyEnvironment(), 'uat')
  })

  test('cannot resolve a production host while the lock is on', async ({ assert }) => {
    await SystemSetting.updateOrCreate(
      { key: SystemSettingKeys.aeronflyActiveEnvironment },
      { value: 'production' }
    )

    await assert.rejects(() => resolveActiveAeronflyFlightBase())
    assert.equal(
      await resolveActiveAeronflyFlightBase().catch((error: Error) => error.message),
      'AeronFly production host is blocked until production settings are confirmed in writing.'
    )
  })

  test('resolves the UAT flight host while the active environment is uat', async ({ assert }) => {
    assert.equal(await resolveActiveAeronflyFlightBase(), AERONFLY_UAT_FLIGHT_BASE)
  })

  test('launch readiness uses resolved credentials and stays fail closed', async ({ assert }) => {
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'db-client',
      clientSecret: 'db-secret',
    })

    const readiness = await currentLaunchReadiness()
    assert.isTrue(readiness.credentialsPresent)
    assert.isFalse(readiness.ready)
    assert.isTrue(readiness.productionBlocked)
    assert.isTrue(readiness.vendorQuestionsOpen)
    assert.notInclude(JSON.stringify(readiness), 'db-secret')
  })

  test('stores ciphertext rather than plaintext', async ({ assert }) => {
    await saveAeronflySlotCredentials({
      slot: 'uat',
      clientId: 'db-client',
      clientSecret: 'db-secret',
    })
    const row = await SystemSetting.findByOrFail(
      'key',
      SystemSettingKeys.aeronflyUatClientSecretEncrypted
    )
    assert.notEqual(row.value, 'db-secret')
    assert.equal(encryption.decrypt(row.value), 'db-secret')
  })
})
