import { test } from '@japa/runner'
import { INITIAL_ROLES } from '#database/seed/core/initial_roles'
import { PERMISSION_ROLE_GRANTS } from '#database/seed/core/permission_role_grants'
import { permissions } from '#start/permissions'

test.group('Roles and permissions', () => {
  test('uses the same bill-app role slugs and hierarchy', ({ assert }) => {
    assert.deepEqual(
      INITIAL_ROLES.map((role) => role.slug),
      [
        'super_admin',
        'cto',
        'admin',
        'operation_supervisor',
        'finance_manager',
        'kyc_manager',
        'super_distributor',
        'master_distributor',
        'distributor',
        'retailer',
      ]
    )
  })

  test('keeps shared bill-app permission keys and adds flight keys', ({ assert }) => {
    const keys = permissions.keys()
    assert.include(keys, 'account.view')
    assert.include(keys, 'member.view')
    assert.include(keys, 'admin:role.view')
    assert.include(keys, 'service.flight')
    assert.include(keys, 'service.hotel')
    assert.include(keys, 'service.bus')
    assert.include(keys, 'service.transfer')
    assert.include(keys, 'service.insurance')
    assert.include(keys, 'report.flight.view')
    assert.include(keys, 'report.hotel.view')
    assert.include(keys, 'report.bus.view')
    assert.include(keys, 'report.transfer.view')
    assert.include(keys, 'report.insurance.view')
    assert.include(keys, 'report.flight.export')
    assert.include(keys, 'audit:flightApiLog.view')
    assert.notInclude(keys, 'service.billPay')
  })

  test('grants CTO every active travel permission and no bill-app payment keys', ({ assert }) => {
    const cto = INITIAL_ROLES.find((role) => role.slug === 'cto')
    assert.exists(cto)
    assert.equal(cto!.name, 'CTO')
    assert.equal(cto!.hierarchyLevel, 5)
    assert.isTrue(cto!.isHidden)
    assert.isTrue(cto!.isSystem)
    assert.equal(cto!.roleType, 'staff')

    const activeKeys = permissions
      .all()
      .filter((entry) => !entry.inactive)
      .map((entry) => entry.key)
    assert.deepEqual([...cto!.permissionKeys].sort(), [...activeKeys].sort())
    assert.include(cto!.permissionKeys, 'admin:role.view')
    assert.include(cto!.permissionKeys, 'admin:systemSettings.view')
    assert.include(cto!.permissionKeys, 'admin:systemSettings.update')
    assert.include(cto!.permissionKeys, 'member.createAdmin')
    assert.notInclude(cto!.permissionKeys, 'service.billPay')
    assert.notInclude(cto!.permissionKeys, 'service.gateway')
    assert.isFalse(cto!.permissionKeys.some((key) => key.startsWith('payment.')))
  })

  test('does not grant member.delete to super admin', ({ assert }) => {
    const superAdmin = INITIAL_ROLES.find((role) => role.slug === 'super_admin')
    assert.exists(superAdmin)
    assert.notInclude(superAdmin!.permissionKeys, 'member.delete')
    assert.include(superAdmin!.permissionKeys, 'service.flight')
  })

  test('grants retailer flight use and report view, not export or role admin', ({ assert }) => {
    const retailer = INITIAL_ROLES.find((role) => role.slug === 'retailer')
    assert.exists(retailer)
    assert.include(retailer!.permissionKeys, 'service.flight')
    assert.include(retailer!.permissionKeys, 'service.hotel')
    assert.include(retailer!.permissionKeys, 'service.bus')
    assert.include(retailer!.permissionKeys, 'service.transfer')
    assert.include(retailer!.permissionKeys, 'service.insurance')
    assert.include(retailer!.permissionKeys, 'report.flight.view')
    assert.include(retailer!.permissionKeys, 'report.hotel.view')
    assert.notInclude(retailer!.permissionKeys, 'report.flight.export')
    assert.notInclude(retailer!.permissionKeys, 'admin:role.view')
  })

  test('grants admin the flight report, export, API log, and not flight use', ({ assert }) => {
    const admin = INITIAL_ROLES.find((role) => role.slug === 'admin')
    assert.exists(admin)
    assert.include(admin!.permissionKeys, 'report.flight.view')
    assert.include(admin!.permissionKeys, 'report.flight.export')
    assert.include(admin!.permissionKeys, 'audit:flightApiLog.view')
    assert.notInclude(admin!.permissionKeys, 'service.flight')
    assert.notInclude(admin!.permissionKeys, 'service.hotel')
    assert.include(admin!.permissionKeys, 'report.hotel.view')
  })

  test('does not grant kyc manager the flight report', ({ assert }) => {
    const kyc = INITIAL_ROLES.find((role) => role.slug === 'kyc_manager')
    assert.exists(kyc)
    assert.notInclude(kyc!.permissionKeys, 'report.flight.view')
    assert.notInclude(kyc!.permissionKeys, 'report.flight.export')
  })

  test('does not put retailer Use keys into additive deploy grants', ({ assert }) => {
    for (const key of [
      'service.flight',
      'service.hotel',
      'service.bus',
      'service.transfer',
      'service.insurance',
    ]) {
      assert.isFalse(PERMISSION_ROLE_GRANTS.some((grant) => grant.permissionKey === key))
    }
  })
})
