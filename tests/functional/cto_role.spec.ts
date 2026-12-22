import { test } from '@japa/runner'
import User from '#models/user'
import Role from '#models/role'
import Account from '#models/account'
import { seedLocalCtoUser } from '#database/seed/core/cto_seeder'
import {
  SEED_CTO_EMAIL,
  SEED_CTO_PASSWORD,
  SEED_RETAILER_EMAIL,
  SEED_ROOT_ADMIN_EMAIL,
} from '#database/seed/core/seed_identity'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

function inertiaPage(html: string) {
  const script = html.match(/<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/)
  if (script?.[1]) {
    return JSON.parse(script[1]) as { props: { user?: { roleName?: string | null } | null } }
  }

  const attr = html.match(/data-page="([^"]+)"/)
  if (attr?.[1]) {
    const decoded = attr[1]
      .replaceAll('&quot;', '"')
      .replaceAll('&#34;', '"')
      .replaceAll('&amp;', '&')
    return JSON.parse(decoded) as { props: { user?: { roleName?: string | null } | null } }
  }

  throw new Error('Inertia page payload missing')
}

async function signInCto(client: any) {
  return client
    .post('/login')
    .form({ login: SEED_CTO_EMAIL, password: SEED_CTO_PASSWORD })
    .redirects(0)
}

test.group('CTO role', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('seeds one CTO user on the existing hidden role and one wallet', async ({ db, assert }) => {
    await seedLocalCtoUser()
    await seedLocalCtoUser()

    const role = await Role.findByOrFail('slug', 'cto')
    const users = await User.query().whereHas('roles', (query) => query.where('roles.id', role.id))
    assert.equal(users.length, 1)
    assert.equal(users[0].email, SEED_CTO_EMAIL)
    await db.assertCount('roles', 10)
    await db.assertHas('roles', { slug: 'cto', is_hidden: true, is_system: true })
    await db.assertCount('accounts', 1)
    const wallet = await Account.findByOrFail('user_id', users[0].id)
    assert.equal(wallet.userId, users[0].id)
  })

  test('re-running the CTO seed leaves another seed user password hash unchanged', async ({
    assert,
  }) => {
    const admin = await createUserWithRole({
      email: SEED_ROOT_ADMIN_EMAIL,
      roleSlug: 'admin',
    })
    const originalHash = admin.password

    await seedLocalCtoUser()
    await seedLocalCtoUser()

    const storedAdmin = await User.findOrFail(admin.id)
    assert.equal(storedAdmin.password, originalHash)

    const cto = await User.findByOrFail('email', SEED_CTO_EMAIL)
    const ctoHash = cto.password
    await seedLocalCtoUser()
    const storedCto = await User.findOrFail(cto.id)
    assert.equal(storedCto.password, ctoHash)
  })

  test('lets the seeded CTO sign in and open the dashboard', async ({ client }) => {
    await seedLocalCtoUser()
    const login = await signInCto(client)
    login.assertStatus(302)
    login.assertHeader('location', '/dashboard')

    const dashboard = await asBrowserPage(client.get('/dashboard').withSession(login.session()))
    dashboard.assertStatus(200)
    dashboard.assertTextIncludes('dashboard/home')
  })

  test('lets a signed-in CTO open system settings and roles', async ({ client, assert }) => {
    await seedLocalCtoUser()
    const login = await signInCto(client)

    const settings = await asBrowserPage(
      client.get('/admin/system-settings').withSession(login.session())
    )
    settings.assertStatus(200)
    settings.assertTextIncludes('admin/system_settings/edit')

    const roles = await asBrowserPage(client.get('/admin/roles').withSession(login.session()))
    roles.assertStatus(200)
    roles.assertTextIncludes('admin/roles/index')
    assert.notInclude(roles.text(), '"slug":"cto"')
    assert.notInclude(roles.text(), '"slug": "cto"')
  })

  test('shares the signed-in CTO role name without the slug', async ({ client, assert }) => {
    await seedLocalCtoUser()
    const login = await signInCto(client)
    const dashboard = await asBrowserPage(client.get('/dashboard').withSession(login.session()))
    dashboard.assertStatus(200)

    const page = inertiaPage(dashboard.text())
    assert.equal(page.props.user?.roleName, 'CTO')
    assert.notEqual(page.props.user?.roleName, 'cto')
    const serializedUser = JSON.stringify(page.props.user)
    assert.notInclude(serializedUser, '"cto"')
    assert.notInclude(serializedUser, '"roleSlug"')
  })

  test('forbids a retailer from roles and system settings', async ({ client }) => {
    await createUserWithRole({ email: SEED_RETAILER_EMAIL, roleSlug: 'retailer' })
    const login = await client
      .post('/login')
      .form({ login: SEED_RETAILER_EMAIL, password: 'Password@123' })
      .redirects(0)

    const roles = await asBrowserPage(
      client.get('/admin/roles').withSession(login.session()).redirects(0)
    )
    roles.assertStatus(302)
    roles.assertHeader('location', '/forbidden')

    const settings = await asBrowserPage(
      client.get('/admin/system-settings').withSession(login.session()).redirects(0)
    )
    settings.assertStatus(302)
    settings.assertHeader('location', '/forbidden')
  })
})
