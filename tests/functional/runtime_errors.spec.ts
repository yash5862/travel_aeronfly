import { test } from '@japa/runner'
import { createUserWithRole, seedRoles } from '#tests/helpers'

test.group('Runtime errors', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('renders the not found page for an unknown route', async ({ client }) => {
    const response = await client.get('/this-page-does-not-exist')
    response.assertStatus(404)
    response.assertTextIncludes('errors/not_found')
  })

  test('renders the forbidden page', async ({ client }) => {
    const response = await client.get('/forbidden')
    response.assertStatus(200)
    response.assertTextIncludes('errors/forbidden')
  })

  test('returns 403 json when a signed-in retailer is denied', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)

    const response = await client
      .get('/admin/roles')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .redirects(0)

    response.assertStatus(403)
    response.assertBodyContains({ message: 'You do not have access to this page.' })
  })

  test('renders the server error page for an unhandled failure', async ({ client }) => {
    const response = await client.get('/__test/boom')
    response.assertStatus(500)
    response.assertTextIncludes('errors/server_error')
  })

  test('rejects login with a validation error for a bad identifier', async ({ client }) => {
    const response = await client
      .post('/login')
      .form({ login: 'not-valid', password: 'Password@123' })
      .redirects(0)

    response.assertStatus(302)
    response.assertFlashMessage('inputErrorsBag', {
      login: ['The login field must be a valid email or 10-digit mobile number'],
    })
  })
})
