import { test } from '@japa/runner'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Permissions', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('lets a retailer open bookings', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const response = await asBrowserPage(client.get('/bookings').withSession(login.session()))
    response.assertStatus(200)
    response.assertTextIncludes('bookings/index')
  })

  test('denies a retailer the roles page', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const response = await asBrowserPage(
      client.get('/admin/roles').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')

    const forbidden = await asBrowserPage(client.get('/forbidden').withSession(login.session()))
    forbidden.assertStatus(200)
    forbidden.assertTextIncludes('errors/forbidden')
  })

  test('lets an admin open roles and settings', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const roles = await asBrowserPage(client.get('/admin/roles').withSession(login.session()))
    roles.assertStatus(200)
    roles.assertTextIncludes('admin/roles/index')

    const settings = await asBrowserPage(
      client.get('/admin/system-settings').withSession(login.session())
    )
    settings.assertStatus(200)
    settings.assertTextIncludes('admin/system_settings/edit')
  })
})
