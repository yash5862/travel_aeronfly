import { test } from '@japa/runner'
import { AccountStatus, isLoginBlockedStatus } from '#values/account_status'

test.group('Account status', () => {
  test('blocks locked and deactivated accounts from login', ({ assert }) => {
    assert.isFalse(isLoginBlockedStatus(AccountStatus.active))
    assert.isTrue(isLoginBlockedStatus(AccountStatus.locked))
    assert.isTrue(isLoginBlockedStatus(AccountStatus.deactivated))
  })
})
