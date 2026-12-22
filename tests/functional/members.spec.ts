import { test } from '@japa/runner'
import User from '#models/user'
import AccountPasswordSetupToken from '#models/account_password_setup_token'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { AccountStatus } from '#values/account_status'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Members', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('redirects /members to the tree and opens tier lists', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const redirect = await asBrowserPage(
      client.get('/members').withSession(login.session()).redirects(0)
    )
    redirect.assertStatus(302)
    redirect.assertHeader('location', '/members/tree')

    const tree = await asBrowserPage(client.get('/members/tree').withSession(login.session()))
    tree.assertStatus(200)
    tree.assertTextIncludes('members/tree')

    const retailers = await asBrowserPage(
      client.get('/members/retailers').withSession(login.session())
    )
    retailers.assertStatus(200)
    retailers.assertTextIncludes('members/tier')
    retailers.assertTextIncludes('Retailers')

    const admins = await asBrowserPage(client.get('/members/admins').withSession(login.session()))
    admins.assertStatus(200)
    admins.assertTextIncludes('Admins')
  })

  test('opens employee lists and create', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const list = await asBrowserPage(
      client.get('/employees/operation-supervisors').withSession(login.session())
    )
    list.assertStatus(200)
    list.assertTextIncludes('members/tier')
    list.assertTextIncludes('Operation Supervisors')

    const create = await asBrowserPage(
      client.get('/employees/create').withSession(login.session()).redirects(0)
    )
    create.assertStatus(302)
  })

  test('lets an admin create a retailer and issues a set-password token', async ({
    client,
    assert,
    db,
  }) => {
    const admin = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')

    const response = await client
      .post('/members/store.json')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({
        roleSlug: 'retailer',
        fullName: 'New Retailer',
        email: 'new-retailer@latrixworld.in',
        phone: '9876543210',
      })

    response.assertStatus(200)
    const body = response.body() as { member: { setupPath: string; email: string } }
    assert.match(body.member.setupPath, /^\/account\/set-password\//)

    const created = await User.findByOrFail('email', 'new-retailer@latrixworld.in')
    assert.equal(created.parentId, admin.id)
    assert.isTrue(created.mustChangePassword)
    await db.assertHas('account_password_setup_tokens', {
      user_id: created.id,
      purpose: 'activation',
    })
    const tokens = await AccountPasswordSetupToken.query().where('user_id', created.id)
    assert.isAbove(tokens.length, 0)
  })

  test('locks a member, writes status history, and blocks login', async ({ client, db }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'admin@latrixworld.in')

    const locked = await client
      .post(`/members/${retailer.id}/lock`)
      .withSession(login.session())
      .form({ reason: 'Suspicious booking pattern observed' })
      .redirects(0)
    locked.assertStatus(302)
    locked.assertFlashMessage('success', 'Member locked.')

    await db.assertHas('account_status_audit_logs', {
      user_id: retailer.id,
      action: 'lock',
    })
    await retailer.refresh()
    // login blocked
    const blocked = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)
    blocked.assertStatus(302)
    blocked.assertFlashMessage('error', 'This account has been locked. Contact your administrator.')

    const unlocked = await client
      .post(`/members/${retailer.id}/unlock`)
      .withSession(login.session())
      .form({ reason: 'QA unlock restores login access' })
      .redirects(0)
    unlocked.assertStatus(302)
    unlocked.assertFlashMessage('success', 'Member unlocked.')

    const restored = await client
      .post('/login')
      .form({ login: 'retailer@latrixworld.in', password: 'Password@123' })
      .redirects(0)
    restored.assertStatus(302)
    restored.assertHeader('location', '/dashboard')
  })

  test('denies a retailer the members tree', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/members/tree').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('stops a distributor from opening a higher tier list', async ({ client }) => {
    await createUserWithRole({ email: 'distributor@latrixworld.in', roleSlug: 'distributor' })
    const login = await signIn(client, 'distributor@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/members/super-distributors').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/forbidden')
  })

  test('lets an employee view members without mutating them', async ({ client }) => {
    await createUserWithRole({
      email: 'ops@latrixworld.in',
      roleSlug: 'operation_supervisor',
    })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    const login = await signIn(client, 'ops@latrixworld.in')

    const list = await asBrowserPage(client.get('/members/retailers').withSession(login.session()))
    list.assertStatus(200)

    const lock = await client
      .post(`/members/${retailer.id}/lock`)
      .withSession(login.session())
      .form({ reason: 'Suspicious booking pattern observed' })
      .redirects(0)
    lock.assertStatus(403)
  })

  test('hides deactivated members from retailer lists', async ({ client, assert }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    await createUserWithRole({
      email: 'gone@latrixworld.in',
      roleSlug: 'retailer',
      accountStatus: AccountStatus.deactivated,
    })
    const login = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(client.get('/members/retailers').withSession(login.session()))
    page.assertStatus(200)
    assert.notInclude(page.text(), 'gone@latrixworld.in')
  })

  test('lets an admin open member wallet JSON and denies a retailer', async ({
    client,
    assert,
  }) => {
    const admin = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: admin.id,
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 25_000,
      description: 'Opening',
      idempotencyKey: 'wallet-json-open',
      channel: AccountTransactionChannel.admin,
    })

    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const allowed = await client
      .get(`/members/${retailer.id}/wallet.json`)
      .withSession(adminLogin.session())
      .header('Accept', 'application/json')
    allowed.assertStatus(200)
    const payload = allowed.body() as {
      wallet: { balance: number; lockedBalance: number; spendable: number }
      member: { roleName: string | null }
    }
    assert.equal(payload.wallet.balance, 25_000)
    assert.equal(payload.member.roleName, 'Retailer')

    const retailerLogin = await signIn(client, 'retailer@latrixworld.in')
    const denied = await client
      .get(`/members/${admin.id}/wallet.json`)
      .withSession(retailerLogin.session())
      .header('Accept', 'application/json')
      .redirects(0)
    denied.assertStatus(403)
  })

  test('lets an admin change parent and role, and denies a retailer', async ({
    client,
    assert,
  }) => {
    const admin = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const distributor = await createUserWithRole({
      email: 'distributor@latrixworld.in',
      roleSlug: 'distributor',
      parentId: admin.id,
    })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: admin.id,
    })
    await createUserWithRole({
      email: 'blocked-retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: admin.id,
    })

    const adminLogin = await signIn(client, 'admin@latrixworld.in')
    const edit = await asBrowserPage(
      client.get(`/members/${retailer.id}/edit`).withSession(adminLogin.session())
    )
    edit.assertStatus(200)
    edit.assertTextIncludes('members/edit')
    edit.assertTextIncludes('canChangeParent')
    edit.assertTextIncludes('canChangeRole')
    edit.assertTextIncludes('roleChangeOptions')
    assert.notInclude(edit.text(), 'canViewPaymentServices')
    assert.notInclude(edit.text(), 'canViewMemberKyc')
    assert.notInclude(edit.text(), 'commissionScheme')

    const parentPage = await asBrowserPage(
      client.get(`/members/${retailer.id}/edit/parent`).withSession(adminLogin.session())
    )
    parentPage.assertStatus(200)
    parentPage.assertTextIncludes('members/edit')
    parentPage.assertTextIncludes('canChangeParent')

    const candidates = await client
      .get(`/members/${retailer.id}/parent-candidates.json`)
      .withSession(adminLogin.session())
      .header('Accept', 'application/json')
    candidates.assertStatus(200)

    const parentUpdate = await client
      .put(`/members/${retailer.id}/parent`)
      .withSession(adminLogin.session())
      .form({ parentId: distributor.id })
      .redirects(0)
    parentUpdate.assertStatus(302)
    await retailer.refresh()
    assert.equal(retailer.parentId, distributor.id)

    const roleUpdate = await client
      .put(`/members/${retailer.id}/role`)
      .withSession(adminLogin.session())
      .form({ roleSlug: 'distributor' })
      .redirects(0)
    roleUpdate.assertStatus(302)
    await retailer.load('roles')
    assert.equal(retailer.roles[0]?.slug, 'distributor')

    const retailerLogin = await signIn(client, 'blocked-retailer@latrixworld.in')
    const deniedParent = await client
      .put(`/members/${admin.id}/parent`)
      .withSession(retailerLogin.session())
      .form({ parentId: distributor.id })
      .redirects(0)
    deniedParent.assertStatus(403)

    const deniedRole = await client
      .put(`/members/${admin.id}/role`)
      .withSession(retailerLogin.session())
      .form({ roleSlug: 'retailer' })
      .redirects(0)
    deniedRole.assertStatus(403)
  })

  test('hides locked wallet breakdown without account.viewMemberBalance', async ({
    client,
    assert,
  }) => {
    const distributor = await createUserWithRole({
      email: 'distributor@latrixworld.in',
      roleSlug: 'distributor',
    })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: distributor.id,
    })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 20_000,
      description: 'Opening',
      idempotencyKey: 'wallet-json-lock-open',
      channel: AccountTransactionChannel.admin,
    })
    await WalletLedgerService.lock({
      actorUserId: distributor.id,
      targetUserId: retailer.id,
      amount: 5_000,
      idempotencyKey: 'wallet-json-lock',
      channel: AccountTransactionChannel.system,
    })

    const login = await signIn(client, 'distributor@latrixworld.in')
    const response = await client
      .get(`/members/${retailer.id}/wallet.json`)
      .withSession(login.session())
      .header('Accept', 'application/json')
    response.assertStatus(200)
    const payload = response.body() as { wallet: { lockedBalance: number; spendable: number } }
    assert.equal(payload.wallet.lockedBalance, 0)
  })
})
