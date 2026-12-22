import { test } from '@japa/runner'
import { asBrowserPage, createUserWithRole, seedRoles } from '#tests/helpers'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'

async function signIn(client: any, email: string) {
  return client.post('/login').form({ login: email, password: 'Password@123' }).redirects(0)
}

test.group('Wallet', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('shows the retailer ledger in rupees', async ({ client }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 5_000_000,
      description: 'Opening',
      idempotencyKey: 'open-wallet-page',
      channel: AccountTransactionChannel.admin,
    })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const page = await asBrowserPage(client.get('/account').withSession(login.session()))
    page.assertStatus(200)
    page.assertTextIncludes('dashboard/account_ledger')
    page.assertTextIncludes('50,000.00')
  })

  test('redirects a retailer away from the old wallet load page', async ({ client }) => {
    await createUserWithRole({ email: 'retailer@latrixworld.in', roleSlug: 'retailer' })
    const login = await signIn(client, 'retailer@latrixworld.in')
    const response = await asBrowserPage(
      client.get('/admin/wallet-load').withSession(login.session()).redirects(0)
    )
    response.assertStatus(302)
    response.assertHeader('location', '/account')
  })

  test('lets an admin load their own wallet in paise', async ({ client, db, assert }) => {
    const admin = await createUserWithRole({
      email: 'admin@latrixworld.in',
      roleSlug: 'admin',
      tpin: '1234',
    })
    const login = await signIn(client, 'admin@latrixworld.in')

    const response = await client
      .post('/account/load')
      .withSession(login.session())
      .header('Accept', 'application/json')
      .json({ amount: 10050, tpin: '1234', idempotencyKey: 'wallet-spec-load' })

    response.assertStatus(200)
    await db.assertHas('account_transactions', {
      to_user_id: admin.id,
      channel: 'admin',
      amount: 10050,
    })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await db.assertMissing('account_transactions', { to_user_id: retailer.id, amount: 10050 })
    assert.isTrue(true)
  })
})
