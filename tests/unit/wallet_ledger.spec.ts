import { test } from '@japa/runner'
import Account from '#models/account'
import AccountTransaction from '#models/account_transaction'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import WalletError from '#exceptions/wallet_error'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { createUserWithRole, seedRoles } from '#tests/helpers'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import SystemSetting from '#models/system_setting'
import { MINIMUM_ACCOUNT_BALANCE_KEY } from '#helpers/wallet/minimum_account_balance'

test.group('Wallet ledger', (group) => {
  group.each.setup(async () => {
    await seedRoles()
  })

  test('debits paise and rejects a second debit with a changed amount', async ({ assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.credit({
      toUserId: user.id,
      amount: 1_000_000,
      description: 'Opening',
      idempotencyKey: 'open-1',
      channel: AccountTransactionChannel.admin,
    })

    const first = await WalletLedgerService.debit({
      userId: user.id,
      amount: 785_200,
      description: 'Ticket',
      idempotencyKey: 'travel-debit:TKT1',
      channel: AccountTransactionChannel.travel,
    })
    const second = await WalletLedgerService.debit({
      userId: user.id,
      amount: 785_200,
      description: 'Ticket',
      idempotencyKey: 'travel-debit:TKT1',
      channel: AccountTransactionChannel.travel,
    })

    assert.equal(first.id, second.id)
    const account = await Account.findByOrFail('user_id', user.id)
    assert.equal(coerceWalletPaise(account.balance), 214_800)

    await assert.rejects(
      () =>
        WalletLedgerService.debit({
          userId: user.id,
          amount: 100,
          description: 'Ticket',
          idempotencyKey: 'travel-debit:TKT1',
          channel: AccountTransactionChannel.travel,
        }),
      WalletError
    )
  })

  test('rejects a debit when spendable balance is short', async ({ assert }) => {
    const user = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
    })
    await WalletLedgerService.getOrCreate(user.id)

    await assert.rejects(
      () =>
        WalletLedgerService.debit({
          userId: user.id,
          amount: 100,
          description: 'Ticket',
          idempotencyKey: 'travel-debit:short',
          channel: AccountTransactionChannel.travel,
        }),
      WalletError
    )

    const rows = await AccountTransaction.query().where('idempotency_key', 'travel-debit:short')
    assert.equal(rows.length, 0)
  })

  test('honors the stored minimum account balance on debit and transfer', async ({ assert }) => {
    const actor = await createUserWithRole({ email: 'admin@latrixworld.in', roleSlug: 'admin' })
    const retailer = await createUserWithRole({
      email: 'retailer@latrixworld.in',
      roleSlug: 'retailer',
      parentId: actor.id,
    })
    await SystemSetting.updateOrCreate({ key: MINIMUM_ACCOUNT_BALANCE_KEY }, { value: '10000' })
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 15_000,
      description: 'Opening',
      idempotencyKey: 'min-balance-open',
      channel: AccountTransactionChannel.admin,
    })

    await assert.rejects(
      () =>
        WalletLedgerService.debit({
          userId: retailer.id,
          amount: 6_000,
          description: 'Ticket',
          idempotencyKey: 'travel-debit:min-floor',
          channel: AccountTransactionChannel.travel,
        }),
      WalletError
    )

    await WalletLedgerService.credit({
      toUserId: actor.id,
      amount: 15_000,
      description: 'Opening',
      idempotencyKey: 'min-balance-admin-open',
      channel: AccountTransactionChannel.admin,
    })
    await assert.rejects(
      () =>
        WalletLedgerService.transfer({
          fromUserId: actor.id,
          toUserId: retailer.id,
          amount: 6_000,
          idempotencyKey: 'transfer-min-floor',
          channel: AccountTransactionChannel.wallet,
        }),
      WalletError
    )

    const account = await Account.findByOrFail('user_id', retailer.id)
    assert.equal(coerceWalletPaise(account.balance), 15_000)
  })
})
