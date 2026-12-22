import { test } from '@japa/runner'
import { AccountStatus } from '#values/account_status'
import { createUserWithRole, seedRoles } from '#tests/helpers'

test.group('Auth', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('renders the login page for a guest', async ({ client }) => {
    const response = await client.get('/login')
    response.assertStatus(200)
    response.assertTextIncludes('auth/login')
  })

  test('redirects a guest away from the dashboard', async ({ client }) => {
    const response = await client.get('/dashboard').redirects(0)
    response.assertStatus(302)
    response.assertHeader('location', '/login')
  })

  test('signs in with email and opens the dashboard', async ({ client }) => {
    await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })

    const login = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    login.assertStatus(302)
    login.assertHeader('location', '/dashboard')

    const dashboard = await client.get('/dashboard').withSession(login.session())
    dashboard.assertStatus(200)
    dashboard.assertTextIncludes('dashboard/home')
  })

  test('signs in with mobile number', async ({ client }) => {
    await createUserWithRole({
      email: 'mobile-retailer@latrixworld.in',
      phone: '9876543210',
      roleSlug: 'retailer',
    })

    const login = await client
      .post('/login')
      .form({ login: '9876543210', password: 'Password@123' })
      .redirects(0)

    login.assertStatus(302)
    login.assertHeader('location', '/dashboard')
  })

  test('rejects a bad password and stays on login', async ({ client }) => {
    await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })

    const login = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'WrongPass@1' })
      .redirects(0)

    login.assertStatus(302)
    login.assertFlashMessage('error', 'Invalid email, mobile, or password.')
  })

  test('rejects a locked account', async ({ client }) => {
    await createUserWithRole({
      email: 'locked@latrixworld.in',
      roleSlug: 'retailer',
      accountStatus: AccountStatus.locked,
    })

    const login = await client
      .post('/login')
      .form({ login: 'locked@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    login.assertStatus(302)
    login.assertFlashMessage('error', 'This account has been locked. Contact your administrator.')
  })

  test('rejects a deactivated account', async ({ client }) => {
    await createUserWithRole({
      email: 'deactivated@latrixworld.in',
      roleSlug: 'retailer',
      accountStatus: AccountStatus.deactivated,
    })

    const login = await client
      .post('/login')
      .form({ login: 'deactivated@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    login.assertStatus(302)
    login.assertFlashMessage(
      'error',
      'This account has been deactivated. Contact your administrator.'
    )
  })

  test('signs out and blocks the dashboard again', async ({ client }) => {
    await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })

    const login = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    const logout = await client.post('/logout').withSession(login.session()).redirects(0)
    logout.assertStatus(302)
    logout.assertHeader('location', '/login')
    logout.assertFlashMessage('success', 'You have been logged out.')

    const dashboard = await client.get('/dashboard').withSession(logout.session()).redirects(0)
    dashboard.assertStatus(302)
    dashboard.assertHeader('location', '/login')
  })
})
