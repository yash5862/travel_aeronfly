import { test } from '@japa/runner'
import { createUserWithRole, seedRoles } from '#tests/helpers'

test.group('Shell', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('renders the login page', async ({ client }) => {
    const response = await client.get('/')
    response.assertStatus(200)
    response.assertTextIncludes('auth/login')
  })

  test('renders the dashboard shell after sign-in', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    const response = await client.get('/dashboard').withSession(login.session())
    response.assertStatus(200)
    response.assertTextIncludes('dashboard/home')
  })
})
