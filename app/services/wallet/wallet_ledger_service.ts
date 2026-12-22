import db from '@adonisjs/lucid/services/db'
import { randomBytes } from 'node:crypto'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Account from '#models/account'
import AccountTransaction from '#models/account_transaction'
import User from '#models/user'
import WalletError from '#exceptions/wallet_error'
import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import {
  assertSpendableAfterDebit,
  getMinimumAccountBalancePaise,
} from '#helpers/wallet/minimum_account_balance'
import type { AccountTransactionChannelValue } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'

type LedgerWrite = {
  fromUserId: number | null
  toUserId: number
  amount: number
  type: string
  description: string
  performedByUserId?: number | null
  idempotencyKey?: string | null
  paymentSourceType?: string | null
  paymentSourceId?: number | null
  channel: AccountTransactionChannelValue
  fromUserOpeningBalance?: number | null
  fromUserClosingBalance?: number | null
  toUserOpeningBalance: number
  toUserClosingBalance: number
}

export default class WalletLedgerService {
  static async getOrCreate(userId: number): Promise<Account> {
    const existing = await Account.findBy('user_id', userId)
    if (existing) {
      return existing
    }
    try {
      return await Account.create({ userId, balance: 0, lockedBalance: 0 })
    } catch {
      return Account.findByOrFail('user_id', userId)
    }
  }

  static async lockWallet(userId: number, trx: TransactionClientContract): Promise<Account> {
    let account = await Account.query({ client: trx }).where('user_id', userId).forUpdate().first()
    if (account) {
      return account
    }

    try {
      await Account.create({ userId, balance: 0, lockedBalance: 0 }, { client: trx })
    } catch {
      // Concurrent create — lock the row that won.
    }

    account = await Account.query({ client: trx }).where('user_id', userId).forUpdate().first()
    if (!account) {
      throw new WalletError(`Account not found for user #${userId}`, 'WALLET_NOT_FOUND')
    }
    return account
  }

  static async debit(input: {
    userId: number
    amount: number
    description: string
    performedByUserId?: number | null
    idempotencyKey: string
    paymentSourceType?: string | null
    paymentSourceId?: number | null
    channel: AccountTransactionChannelValue
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }

    return db.transaction(async (trx) => {
      const existing = await AccountTransaction.query({ client: trx })
        .where('idempotency_key', input.idempotencyKey)
        .first()
      if (existing) {
        if (coerceWalletPaise(existing.amount) !== amountPaise) {
          throw new WalletError(
            'A wallet debit already exists for this checkout with a different amount.',
            'IDEMPOTENCY_AMOUNT_MISMATCH'
          )
        }
        return existing
      }

      const user = await User.find(input.userId, { client: trx })
      if (!user || user.isDeactivated) {
        throw new WalletError('This member account is deactivated', 'MEMBER_INACTIVE')
      }

      const account = await this.lockWallet(input.userId, trx)
      const balance = coerceWalletPaise(account.balance)
      const spendable = walletSpendablePaise(account)
      if (spendable < amountPaise) {
        throw new WalletError('Insufficient balance', 'INSUFFICIENT_BALANCE')
      }
      const minimumBalancePaise = await getMinimumAccountBalancePaise(trx)
      assertSpendableAfterDebit(spendable, amountPaise, minimumBalancePaise)

      account.balance = balance - amountPaise
      await account.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: input.userId,
          toUserId: input.userId,
          amount: amountPaise,
          type: WalletTransactionType.debit,
          description: input.description,
          performedByUserId: input.performedByUserId ?? input.userId,
          idempotencyKey: input.idempotencyKey,
          paymentSourceType: input.paymentSourceType ?? null,
          paymentSourceId: input.paymentSourceId ?? null,
          channel: input.channel,
          fromUserOpeningBalance: balance,
          fromUserClosingBalance: account.balance,
          toUserOpeningBalance: balance,
          toUserClosingBalance: account.balance,
        },
        trx
      )
    })
  }

  static async credit(input: {
    toUserId: number
    amount: number
    description: string
    performedByUserId?: number | null
    idempotencyKey: string
    paymentSourceType?: string | null
    paymentSourceId?: number | null
    channel: AccountTransactionChannelValue
    type?: string
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }

    return db.transaction(async (trx) => {
      const existing = await AccountTransaction.query({ client: trx })
        .where('idempotency_key', input.idempotencyKey)
        .first()
      if (existing) {
        return existing
      }

      const account = await this.lockWallet(input.toUserId, trx)
      const opening = coerceWalletPaise(account.balance)
      account.balance = opening + amountPaise
      await account.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: null,
          toUserId: input.toUserId,
          amount: amountPaise,
          type: input.type ?? WalletTransactionType.topup,
          description: input.description,
          performedByUserId: input.performedByUserId ?? null,
          idempotencyKey: input.idempotencyKey,
          paymentSourceType: input.paymentSourceType ?? null,
          paymentSourceId: input.paymentSourceId ?? null,
          channel: input.channel,
          fromUserOpeningBalance: null,
          fromUserClosingBalance: null,
          toUserOpeningBalance: opening,
          toUserClosingBalance: account.balance,
        },
        trx
      )
    })
  }

  static async transfer(input: {
    fromUserId: number
    toUserId: number
    amount: number
    description?: string
    performedByUserId?: number
    idempotencyKey?: string
    channel: AccountTransactionChannelValue
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }
    if (input.fromUserId === input.toUserId) {
      throw new WalletError('Cannot transfer to the same wallet', 'INVALID_TARGET')
    }

    return db.transaction(async (trx) => {
      const existing = await this.resolveIdempotent(input.idempotencyKey, trx)
      if (existing) {
        return existing
      }

      await this.assertActiveMember(input.fromUserId, trx)
      await this.assertActiveMember(input.toUserId, trx)

      const accounts = await this.lockAccounts([input.fromUserId, input.toUserId], trx)
      const fromAccount = accounts.get(input.fromUserId)!
      const toAccount = accounts.get(input.toUserId)!

      const fromBalance = coerceWalletPaise(fromAccount.balance)
      const fromSpendable = walletSpendablePaise(fromAccount)
      if (fromSpendable < amountPaise) {
        throw new WalletError('Insufficient balance', 'INSUFFICIENT_BALANCE')
      }
      const minimumBalancePaise = await getMinimumAccountBalancePaise(trx)
      assertSpendableAfterDebit(fromSpendable, amountPaise, minimumBalancePaise)

      const fromOpening = fromBalance
      const toOpening = coerceWalletPaise(toAccount.balance)

      fromAccount.balance = fromBalance - amountPaise
      toAccount.balance = toOpening + amountPaise

      await fromAccount.useTransaction(trx).save()
      await toAccount.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: input.fromUserId,
          toUserId: input.toUserId,
          amount: amountPaise,
          type: WalletTransactionType.topup,
          description: input.description || `Balance transfer to user #${input.toUserId}`,
          performedByUserId: input.performedByUserId ?? input.fromUserId,
          idempotencyKey: input.idempotencyKey ?? null,
          channel: input.channel,
          fromUserOpeningBalance: fromOpening,
          fromUserClosingBalance: fromAccount.balance,
          toUserOpeningBalance: toOpening,
          toUserClosingBalance: toAccount.balance,
        },
        trx
      )
    })
  }

  static async revert(input: {
    actorUserId: number
    fromUserId: number
    amount: number
    description?: string
    idempotencyKey?: string
    channel: AccountTransactionChannelValue
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }

    return db.transaction(async (trx) => {
      const existing = await this.resolveIdempotent(input.idempotencyKey, trx)
      if (existing) {
        return existing
      }

      await this.assertActiveMember(input.fromUserId, trx)
      await this.assertActiveMember(input.actorUserId, trx)

      const accounts = await this.lockAccounts([input.fromUserId, input.actorUserId], trx)
      const fromAccount = accounts.get(input.fromUserId)!
      const toAccount = accounts.get(input.actorUserId)!

      const fromBalance = coerceWalletPaise(fromAccount.balance)
      const fromSpendable = walletSpendablePaise(fromAccount)
      if (fromSpendable < amountPaise) {
        throw new WalletError('Insufficient spendable balance to revert', 'INSUFFICIENT_BALANCE')
      }
      const minimumBalancePaise = await getMinimumAccountBalancePaise(trx)
      assertSpendableAfterDebit(fromSpendable, amountPaise, minimumBalancePaise)

      const fromOpening = fromBalance
      const toOpening = coerceWalletPaise(toAccount.balance)

      fromAccount.balance = fromBalance - amountPaise
      toAccount.balance = toOpening + amountPaise

      await fromAccount.useTransaction(trx).save()
      await toAccount.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: input.fromUserId,
          toUserId: input.actorUserId,
          amount: amountPaise,
          type: WalletTransactionType.revert,
          description: input.description || `Balance reverted from user #${input.fromUserId}`,
          performedByUserId: input.actorUserId,
          idempotencyKey: input.idempotencyKey ?? null,
          channel: input.channel,
          fromUserOpeningBalance: fromOpening,
          fromUserClosingBalance: fromAccount.balance,
          toUserOpeningBalance: toOpening,
          toUserClosingBalance: toAccount.balance,
        },
        trx
      )
    })
  }

  static async lock(input: {
    actorUserId: number
    targetUserId: number
    amount: number
    description?: string
    idempotencyKey?: string
    channel: AccountTransactionChannelValue
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }

    return db.transaction(async (trx) => {
      const existing = await this.resolveIdempotent(input.idempotencyKey, trx)
      if (existing) {
        return existing
      }

      await this.assertActiveMember(input.targetUserId, trx)

      const account = await this.lockWallet(input.targetUserId, trx)
      const balance = coerceWalletPaise(account.balance)
      const spendable = walletSpendablePaise(account)
      if (spendable < amountPaise) {
        throw new WalletError('Insufficient spendable balance to lock', 'INSUFFICIENT_BALANCE')
      }

      const toOpening = balance
      account.lockedBalance = coerceWalletPaise(account.lockedBalance) + amountPaise
      await account.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: null,
          toUserId: input.targetUserId,
          amount: amountPaise,
          type: WalletTransactionType.lock,
          description: input.description || `Balance locked for user #${input.targetUserId}`,
          performedByUserId: input.actorUserId,
          idempotencyKey: input.idempotencyKey ?? null,
          channel: input.channel,
          fromUserOpeningBalance: null,
          fromUserClosingBalance: null,
          toUserOpeningBalance: toOpening,
          toUserClosingBalance: balance,
        },
        trx
      )
    })
  }

  static async unlock(input: {
    actorUserId: number
    targetUserId: number
    amount: number
    description?: string
    idempotencyKey?: string
    channel: AccountTransactionChannelValue
  }) {
    const amountPaise = coerceWalletPaise(input.amount)
    if (amountPaise <= 0) {
      throw new WalletError('Amount must be positive', 'INVALID_AMOUNT')
    }

    return db.transaction(async (trx) => {
      const existing = await this.resolveIdempotent(input.idempotencyKey, trx)
      if (existing) {
        return existing
      }

      await this.assertActiveMember(input.targetUserId, trx)

      const account = await this.lockWallet(input.targetUserId, trx)
      const locked = coerceWalletPaise(account.lockedBalance)

      if (locked < amountPaise) {
        throw new WalletError('Insufficient locked balance to unlock', 'INSUFFICIENT_LOCKED')
      }

      const balance = coerceWalletPaise(account.balance)
      const toOpening = balance

      account.lockedBalance = locked - amountPaise
      await account.useTransaction(trx).save()

      return this.append(
        {
          fromUserId: null,
          toUserId: input.targetUserId,
          amount: amountPaise,
          type: WalletTransactionType.unlock,
          description: input.description || `Balance unlocked for user #${input.targetUserId}`,
          performedByUserId: input.actorUserId,
          idempotencyKey: input.idempotencyKey ?? null,
          channel: input.channel,
          fromUserOpeningBalance: null,
          fromUserClosingBalance: null,
          toUserOpeningBalance: toOpening,
          toUserClosingBalance: balance,
        },
        trx
      )
    })
  }

  private static async resolveIdempotent(
    idempotencyKey: string | undefined,
    trx: TransactionClientContract
  ) {
    if (!idempotencyKey) {
      return null
    }
    return AccountTransaction.query({ client: trx })
      .where('idempotency_key', idempotencyKey)
      .first()
  }

  private static async assertActiveMember(userId: number, trx: TransactionClientContract) {
    const user = await User.find(userId, { client: trx })
    if (!user || user.isDeactivated) {
      throw new WalletError('This member account is deactivated', 'MEMBER_INACTIVE')
    }
  }

  private static async lockAccounts(userIds: number[], trx: TransactionClientContract) {
    const unique = [...new Set(userIds)].sort((a, b) => a - b)
    const accounts = new Map<number, Account>()
    for (const userId of unique) {
      accounts.set(userId, await this.lockWallet(userId, trx))
    }
    return accounts
  }

  private static async append(input: LedgerWrite, trx: TransactionClientContract) {
    return AccountTransaction.create(
      {
        ...input,
        referenceId: `TRV${Date.now()}${randomBytes(3).toString('hex')}`.slice(0, 32),
      },
      { client: trx }
    )
  }
}
