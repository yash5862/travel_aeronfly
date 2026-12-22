import { test } from '@japa/runner'
import { isValidLoginIdentifier, normalizeLoginIdentifier } from '#helpers/auth/login_identifier'

test.group('Login identifier', () => {
  test('normalizes email to lowercase and keeps a valid mobile', async ({ assert }) => {
    assert.equal(normalizeLoginIdentifier('  Retailer@LatrixWorld.IN '), 'retailer@latrixworld.in')
    assert.equal(normalizeLoginIdentifier('9876543210'), '9876543210')
  })

  test('accepts email or 10-digit mobile and rejects other values', async ({ assert }) => {
    assert.isTrue(await isValidLoginIdentifier('retailer@latrixworld.in'))
    assert.isTrue(await isValidLoginIdentifier('9876543210'))
    assert.isFalse(await isValidLoginIdentifier('12345'))
    assert.isFalse(await isValidLoginIdentifier('not-an-email'))
  })
})
