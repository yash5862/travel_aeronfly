import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import Role from '#models/role'
import User from '#models/user'
import { createUserWithRole, passwordMatches, seedRoles } from '#tests/helpers'

test.group('Database', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('creates users, roles, and user_roles tables', async ({ assert }) => {
    const tables = [
      'users',
      'roles',
      'user_roles',
      'aeronfly_api_logs',
      'flight_searches',
      'flight_quotes',
      'accounts',
      'account_transactions',
      'flight_bookings',
      'hotel_searches',
      'hotel_bookings',
      'bus_searches',
      'bus_bookings',
      'transfer_searches',
      'transfer_bookings',
      'insurance_searches',
      'insurance_bookings',
    ]
    for (const table of tables) {
      const exists = await db.connection().schema.hasTable(table)
      assert.isTrue(exists)
    }
  })

  test('seeds the bill-app role catalogue', async ({ db: dbAsserts }) => {
    await dbAsserts.assertCount('roles', 10)
    await dbAsserts.assertHas('roles', { slug: 'retailer', role_type: 'member' })
    await dbAsserts.assertHas('roles', { slug: 'super_admin', is_hidden: true })
  })

  test('stores a hashed password and role pivot', async ({ db: dbAsserts, assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })

    await dbAsserts.assertHas('users', { email: 'retailer@latrixworld.in' })
    const role = await Role.findByOrFail('slug', 'retailer')
    await dbAsserts.assertHas('user_roles', { user_id: user.id, role_id: role.id })

    const stored = await User.findOrFail(user.id)
    assert.notEqual(stored.password, 'Password@123')
    assert.isTrue(await passwordMatches(stored, 'Password@123'))
  })

  test('rejects a duplicate email', async ({ assert }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })

    await assert.rejects(() =>
      User.create({
        email: 'retailer@latrixworld.in',
        fullName: 'Duplicate',
        password: 'Password@123',
        accountStatus: 0,
      })
    )
  })

  test('adds a product column on aeronfly api logs', async ({ assert }) => {
    const exists = await db.connection().schema.hasColumn('aeronfly_api_logs', 'product')
    assert.isTrue(exists)
  })

  test('adds cancel columns on flight bookings', async ({ assert }) => {
    const columns = [
      'cancel_request_id',
      'cancellation_charges_paise',
      'quoted_refund_paise',
      'confirmed_refund_paise',
      'cancel_payload',
    ]
    for (const column of columns) {
      const exists = await db.connection().schema.hasColumn('flight_bookings', column)
      assert.isTrue(exists)
    }
  })

  test('denied permissions are removed from the effective set', async ({ assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await user.denyPermission('service.flight')
    const effective = await user.getPermissions()
    assert.notInclude(effective, 'service.flight')
    assert.include(effective, 'report.flight.view')
  })
})
