import { test } from '@japa/runner'
import Role from '#models/role'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

function inertiaPage(html: string) {
  const script = html.match(/<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/)
  if (script?.[1]) {
    return JSON.parse(script[1]) as {
      props: {
        roleGroups: Array<{ roles: Array<{ name: string }> }>
        roles: Array<{ name: string }>
      }
    }
  }

  const attr = html.match(/data-page="([^"]+)"/)
  if (attr?.[1]) {
    const decoded = attr[1]
      .replaceAll('&quot;', '"')
      .replaceAll('&#34;', '"')
      .replaceAll('&amp;', '&')
    return JSON.parse(decoded) as {
      props: {
        roleGroups: Array<{ roles: Array<{ name: string }> }>
        roles: Array<{ name: string }>
      }
    }
  }

  throw new Error('Inertia page payload missing')
}

test.group('Roles and permissions admin', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('lists roles without slug copy and hides system roles from admin', async ({
    client,
    assert,
  }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(client.get('/admin/roles').withSession(login.session()))
    page.assertStatus(200)
    page.assertTextIncludes('admin/roles/index')
    page.assertTextIncludes('Admin')
    assert.notInclude(page.text(), 'super_admin')
    assert.notInclude(page.text(), 'Super Admin')
    assert.notInclude(page.text(), 'cto')
    assert.notInclude(page.text(), 'CTO')
    assert.notInclude(page.text(), '"slug"')
  })

  test('lets an admin edit a member role and open the catalog', async ({ client, assert }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const retailerRole = await Role.findByOrFail('slug', 'retailer')

    const edit = await asBrowserPage(
      client.get(`/admin/roles/${retailerRole.id}/edit`).withSession(login.session())
    )
    edit.assertStatus(200)
    edit.assertTextIncludes('admin/roles/edit')
    assert.notInclude(edit.text(), 'super_admin')

    const catalog = await asBrowserPage(
      client.get('/admin/permissions').withSession(login.session())
    )
    catalog.assertStatus(200)
    catalog.assertTextIncludes('admin/permissions/index')
    catalog.assertTextIncludes('View own ledger')
    assert.notInclude(catalog.text(), 'Super Admin')
    assert.notInclude(catalog.text(), 'super_admin')
  })

  test('hides system role names from a super admin', async ({ client, assert }) => {
    await createUserWithRole({
      email: 'superadmin@latrixworld.in',
      roleSlug: 'super_admin',
      password: 'SuperAdmin@123',
    })
    const login = await client
      .post('/login')
      .form({ login: 'superadmin@latrixworld.in', password: 'SuperAdmin@123' })
      .redirects(0)
    const page = await asBrowserPage(client.get('/admin/roles').withSession(login.session()))
    page.assertStatus(200)
    const rolesPage = inertiaPage(page.text())
    const listedRoleNames = rolesPage.props.roleGroups.flatMap((roleGroup) =>
      roleGroup.roles.map((role) => role.name)
    )
    assert.notInclude(listedRoleNames, 'Super Admin')
    assert.notInclude(listedRoleNames, 'CTO')
    assert.notInclude(page.text(), 'super_admin')
    assert.notInclude(page.text(), 'System roles')

    const catalog = await asBrowserPage(
      client.get('/admin/permissions').withSession(login.session())
    )
    catalog.assertStatus(200)
    const catalogPage = inertiaPage(catalog.text())
    const catalogRoleNames = catalogPage.props.roles.map((role) => role.name)
    assert.notInclude(catalogRoleNames, 'Super Admin')
    assert.notInclude(catalogRoleNames, 'CTO')
    assert.notInclude(catalog.text(), 'super_admin')
  })

  test('saves a per-member permission override', async ({ client, db }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'admin@latrixworld.in')

    const show = await client
      .get(`/admin/members/${retailer.id}/permissions`)
      .withSession(login.session())
      .header('Accept', 'application/json')
    show.assertStatus(200)

    const update = await client
      .put(`/admin/members/${retailer.id}/permissions`)
      .withSession(login.session())
      .json({ granted: ['account.filterType'], denied: ['service.flight'] })
      .redirects(0)
    update.assertStatus(302)
    await db.assertHas('users', { id: retailer.id })
  })

  test('denies a retailer the permission catalog', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/admin/permissions').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })
})
