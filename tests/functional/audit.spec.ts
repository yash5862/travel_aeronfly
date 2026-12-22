import { test } from '@japa/runner'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Audit', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('lets an admin open activity logs, status history, and flight API logs', async ({
    client,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const activity = await asBrowserPage(
      client.get('/audit/activity-logs').withSession(login.session())
    )
    activity.assertStatus(200)
    activity.assertTextIncludes('audit/activity_logs/index')

    const history = await asBrowserPage(
      client.get('/audit/account-status-history').withSession(login.session())
    )
    history.assertStatus(200)
    history.assertTextIncludes('audit/account_status_history/index')

    const flightLogs = await asBrowserPage(
      client.get('/audit/flight-api-logs').withSession(login.session())
    )
    flightLogs.assertStatus(200)
    flightLogs.assertTextIncludes('audit/flight_api_logs')
  })

  test('redirects the old flight API log URL', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/admin/flight-api-logs').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/audit/flight-api-logs')
  })

  test('denies a retailer the audit pages', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const activity = await asBrowserPage(
      client.get('/audit/activity-logs').withSession(login.session()).redirects(0)
    )
    activity.assertStatus(302)
    activity.assertHeader('location', '/forbidden')
  })
})
