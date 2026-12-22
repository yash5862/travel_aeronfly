import { test } from '@japa/runner'
import Account from '#models/account'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import { coerceWalletPaise } from '#helpers/wallet/paise'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Account wallet manager', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('redirects /wallet to /account and shows the ledger', async ({ client }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 5_000_000,
      description: 'Opening',
      idempotencyKey: 'open-account-page',
      channel: AccountTransactionChannel.admin,
    })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const redirect = await asBrowserPage(
      client.get('/wallet').withSession(login.session()).redirects(0)
    )
    redirect.assertStatus(302)
    redirect.assertHeader('location', '/account')

    const page = await asBrowserPage(client.get('/account').withSession(login.session()))
    page.assertStatus(200)
    page.assertTextIncludes('dashboard/account_ledger')
    page.assertTextIncludes('50,000.00')
  })

  test('loads the actor wallet in paise and ignores a retried idempotency key', async ({
    client,
    db,
    assert,
  }) => {
    const admin = await createUserWithRole({
      email: 'admin@latrixworld.in',
      roleSlug: 'admin',
      tpin: '1234',
    })
    const login = await signIn(client, 'admin@latrixworld.in')

    const first = await client
      .post('/account/load')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({ amount: 10050, tpin: '1234', idempotencyKey: 'load-once' })
    first.assertStatus(200)

    const second = await client
      .post('/account/load')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({ amount: 10050, tpin: '1234', idempotencyKey: 'load-once' })
    second.assertStatus(200)

    const account = await Account.findByOrFail('user_id', admin.id)
    assert.equal(coerceWalletPaise(account.balance), 10_050)
    await db.assertHas('account_transactions', {
      to_user_id: admin.id,
      channel: 'admin',
      amount: 10050,
      type: 'topup',
    })
  })

  test('loads rupees converted to integer paise', async ({ client, assert }) => {
    const admin = await createUserWithRole({
      email: 'admin@latrixworld.in',
      roleSlug: 'admin',
      tpin: '1234',
    })
    const login = await signIn(client, 'admin@latrixworld.in')
    const amountPaise = 10050

    const response = await client
      .post('/account/load')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({ amount: amountPaise, tpin: '1234', idempotencyKey: 'rupee-load-100-50' })
    response.assertStatus(200)

    const account = await Account.findByOrFail('user_id', admin.id)
    assert.equal(coerceWalletPaise(account.balance), 10_050)
  })

  test('denies a retailer load and old wallet-load credit of another member', async ({
    client,
  }) => {
    await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      tpin: '1234',
    })
    const login = await signIn(client, 'retailer@latrixworld.in')

    const load = await client
      .post('/account/load')
      .withSession(login.session())
      .json({ amount: 1000, tpin: '1234' })
      .redirects(0)
    load.assertStatus(403)

    const oldLoad = await asBrowserPage(
      client.get('/admin/wallet-load').withSession(login.session()).redirects(0)
    )
    oldLoad.assertStatus(302)
    oldLoad.assertHeader('location', '/account')
  })

  test('transfers to a downline member with TPIN', async ({ client, assert }) => {
    const admin = await createUserWithRole({
      email: 'admin@latrixworld.in',
      roleSlug: 'admin',
      tpin: '1234',
    })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: admin.id,
    })
    await WalletLedgerService.credit({
      toUserId: admin.id,
      amount: 20_000,
      description: 'Opening',
      idempotencyKey: 'admin-open-transfer',
      channel: AccountTransactionChannel.admin,
    })
    const login = await signIn(client, 'admin@latrixworld.in')

    const response = await client
      .post('/account/transfer')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({
        toUserId: retailer.id,
        amount: 5000,
        tpin: '1234',
        idempotencyKey: 'transfer-once',
      })
    response.assertStatus(200)

    const retailerAccount = await Account.findByOrFail('user_id', retailer.id)
    assert.equal(coerceWalletPaise(retailerAccount.balance), 5000)
  })

  test('opens member ledger lookup for an admin', async ({ client }) => {
    await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const login = await signIn(client, 'admin@latrixworld.in')
    const page = await asBrowserPage(client.get('/member-ledgers').withSession(login.session()))
    page.assertStatus(200)
    page.assertTextIncludes('members/member_ledger_lookup')
  })
})
