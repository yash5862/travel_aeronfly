import type { HttpContext } from '@adonisjs/core/http'
import { errors as vineErrors } from '@vinejs/vine'
import AccountFavorite from '#models/account_favorite'
import AccountTransaction from '#models/account_transaction'
import User from '#models/user'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import ActivityLogService from '#services/activity/activity_log_service'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { ActivityActions } from '#constants/activity/activity_actions'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'
import { assertUserTpin } from '#helpers/auth/verify_user_tpin'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import {
  canViewWalletLockedBreakdown,
  walletBalancePayloadForViewer,
} from '#helpers/wallet/wallet_locked_visibility'
import { formatPaise } from '#helpers/money/paise'
import { permissions } from '#start/permissions'
import WalletError from '#exceptions/wallet_error'
import {
  accountFavoriteValidator,
  accountLoadBalanceValidator,
  walletMemberAmountValidator,
  walletTransferValidator,
} from '#validators/wallet/wallet'

export default class AccountController {
  private wantsJson(request: HttpContext['request']) {
    return request.header('Accept')?.includes('application/json') ?? false
  }

  private accountActionResponse(ctx: HttpContext, ok: boolean, message: string) {
    if (this.wantsJson(ctx.request)) {
      return ok
        ? ctx.response.json({ success: true, message })
        : ctx.response.status(422).json({ error: message })
    }

    ctx.session.flash(ok ? 'success' : 'error', message)
    return ctx.response.redirect().back()
  }

  private validationErrorResponse(
    ctx: HttpContext,
    error: InstanceType<typeof vineErrors.E_VALIDATION_ERROR>
  ) {
    const message = error.messages[0]?.message ?? 'Invalid input.'
    if (this.wantsJson(ctx.request)) {
      return ctx.response.status(422).json({ error: message })
    }
    throw error
  }

  private missingTpinResponse(ctx: HttpContext) {
    const message = 'Set a Transaction PIN before moving wallet balance.'
    if (this.wantsJson(ctx.request)) {
      return ctx.response.status(422).json({ error: message, redirect: '/dashboard/profile/tpin' })
    }
    ctx.session.flash('error', message)
    return ctx.response.redirect().toPath('/dashboard/profile/tpin')
  }

  async index({ inertia, auth, request }: HttpContext) {
    const user = auth.getUserOrFail()
    const wallet = await WalletLedgerService.getOrCreate(user.id)
    const access = await permissions.createAccessFor(user)
    const canFilterByType = access.allows('account.filterType')
    const canViewLockEntries = access.allows('account.viewLockEntries')
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const type = canFilterByType ? String(request.input('type', '')).trim() : ''

    const query = AccountTransaction.query()
      .where((builder) => {
        builder.where('from_user_id', user.id).orWhere('to_user_id', user.id)
      })
      .orderBy('id', 'desc')

    if (!canViewLockEntries) {
      query.whereNotIn('type', ['lock', 'unlock'])
    }
    if (type) {
      query.where('type', type)
    }

    const transactions = await query.paginate(page, 25)
    const favorites = await this.favoriteUsersFor(user.id)

    return inertia.render('dashboard/account_ledger', {
      viewerId: user.id,
      canLoadBalance: access.allows('account.load'),
      canFilterByType,
      canExportLedger: access.allows('account.exportLedger'),
      canTransfer: access.allows('account.transfer'),
      account: walletBalancePayloadForViewer(wallet, canViewWalletLockedBreakdown(access)),
      favorites,
      filters: { type: type || null },
      transactions: {
        data: transactions.all().map((row) => ({
          id: row.id,
          type: row.type,
          channel: row.channel,
          amount: coerceWalletPaise(row.amount),
          amountLabel: formatPaise(coerceWalletPaise(row.amount)),
          description: row.description,
          createdAt: row.createdAt.toISO(),
        })),
        meta: transactions.getMeta(),
      },
    })
  }

  async export({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const rows = await AccountTransaction.query()
      .where((builder) => {
        builder.where('from_user_id', user.id).orWhere('to_user_id', user.id)
      })
      .orderBy('id', 'desc')
      .limit(5000)

    const lines = ['When,Type,Channel,AmountPaise,Description']
    for (const row of rows) {
      lines.push(
        [
          row.createdAt.toISO() ?? '',
          row.type,
          row.channel,
          String(coerceWalletPaise(row.amount)),
          row.description,
        ]
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(',')
      )
    }

    response.header('Content-Type', 'text/csv; charset=utf-8')
    response.header('Content-Disposition', 'attachment; filename="my-ledger.csv"')
    return response.send(lines.join('\n'))
  }

  async recent({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const wallet = await WalletLedgerService.getOrCreate(user.id)
    const access = await permissions.createAccessFor(user)
    const hideLockUnlock = !access.allows('account.viewLockEntries')
    const query = AccountTransaction.query().where((q) => {
      q.where('from_user_id', user.id).orWhere('to_user_id', user.id)
    })
    if (hideLockUnlock) {
      query.whereNotIn('type', ['lock', 'unlock'])
    }
    const transactions = await query.orderBy('id', 'desc').limit(15)
    const walletView = walletBalancePayloadForViewer(wallet, canViewWalletLockedBreakdown(access))

    return response.json({
      balance: walletView.balance,
      lockedBalance: walletView.lockedBalance,
      spendable: walletView.spendable,
      viewerId: user.id,
      transactions: transactions.map((row) => ({
        id: row.id,
        type: row.type,
        amount: coerceWalletPaise(row.amount),
        description: row.description,
      })),
    })
  }

  async load(ctx: HttpContext) {
    const user = ctx.auth.getUserOrFail()
    if (!user.tpin) {
      return this.missingTpinResponse(ctx)
    }

    let payload
    try {
      payload = await ctx.request.validateUsing(accountLoadBalanceValidator)
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return this.validationErrorResponse(ctx, error)
      }
      throw error
    }

    try {
      await assertUserTpin(user, payload.tpin)
      await WalletLedgerService.credit({
        toUserId: user.id,
        amount: payload.amount,
        description: payload.description?.trim() || 'Balance loaded',
        performedByUserId: user.id,
        idempotencyKey: payload.idempotencyKey,
        channel: AccountTransactionChannel.admin,
        type: WalletTransactionType.topup,
      })
    } catch (error: unknown) {
      const message = error instanceof WalletError ? error.message : 'Load balance failed.'
      return this.accountActionResponse(ctx, false, message)
    }

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.accountLoadBalance,
      description: `Loaded ${formatPaise(payload.amount)} into own account`,
      meta: { amount: payload.amount },
      request: ctx.request,
    })

    return this.accountActionResponse(ctx, true, 'Balance loaded successfully.')
  }

  async transfer(ctx: HttpContext) {
    const user = ctx.auth.getUserOrFail()
    if (!user.tpin) {
      return this.missingTpinResponse(ctx)
    }

    let payload
    try {
      payload = await ctx.request.validateUsing(walletTransferValidator)
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return this.validationErrorResponse(ctx, error)
      }
      throw error
    }

    const hierarchy = new UserHierarchyService()
    if (!(await hierarchy.canManageMemberWallet(user, payload.toUserId))) {
      return this.accountActionResponse(ctx, false, 'You can only transfer to a downline member.')
    }

    try {
      await assertUserTpin(user, payload.tpin)
      await WalletLedgerService.transfer({
        fromUserId: user.id,
        toUserId: payload.toUserId,
        amount: payload.amount,
        description: payload.description,
        performedByUserId: user.id,
        idempotencyKey: payload.idempotencyKey,
        channel: AccountTransactionChannel.wallet,
      })
    } catch (error: unknown) {
      const message = error instanceof WalletError ? error.message : 'Transfer failed.'
      return this.accountActionResponse(ctx, false, message)
    }

    await ActivityLogService.log({
      userId: user.id,
      action: ActivityActions.walletTransfer,
      description: `Transferred ${formatPaise(payload.amount)} to user #${payload.toUserId}`,
      meta: { toUserId: payload.toUserId, amount: payload.amount },
      request: ctx.request,
    })

    return this.accountActionResponse(ctx, true, 'Balance transferred successfully.')
  }

  async revert(ctx: HttpContext) {
    return this.memberAmountAction(ctx, 'revert')
  }

  async lock(ctx: HttpContext) {
    return this.memberAmountAction(ctx, 'lock')
  }

  async unlock(ctx: HttpContext) {
    return this.memberAmountAction(ctx, 'unlock')
  }

  async toggleFavorite({ request, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const { userId } = await request.validateUsing(accountFavoriteValidator)
    const hierarchy = new UserHierarchyService()

    if (!(await hierarchy.canManageMemberWallet(user, userId))) {
      return response.status(403).json({ error: 'Not a downline member' })
    }

    const existing = await AccountFavorite.query()
      .where('user_id', user.id)
      .where('favorite_user_id', userId)
      .first()

    if (existing) {
      await existing.delete()
      return response.json({ favorited: false })
    }

    await AccountFavorite.create({ userId: user.id, favoriteUserId: userId })
    return response.json({ favorited: true })
  }

  async clearFavorites({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    await AccountFavorite.query().where('user_id', user.id).delete()
    return response.json({ cleared: true })
  }

  private async memberAmountAction(ctx: HttpContext, action: 'revert' | 'lock' | 'unlock') {
    const user = ctx.auth.getUserOrFail()
    if (!user.tpin) {
      return this.missingTpinResponse(ctx)
    }

    let payload
    try {
      payload = await ctx.request.validateUsing(walletMemberAmountValidator)
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return this.validationErrorResponse(ctx, error)
      }
      throw error
    }

    const hierarchy = new UserHierarchyService()
    if (!(await hierarchy.canManageMemberWallet(user, payload.userId))) {
      return this.accountActionResponse(ctx, false, 'You can only manage a downline wallet.')
    }

    try {
      await assertUserTpin(user, payload.tpin)
      if (action === 'revert') {
        await WalletLedgerService.revert({
          actorUserId: user.id,
          fromUserId: payload.userId,
          amount: payload.amount,
          description: payload.description,
          idempotencyKey: payload.idempotencyKey,
          channel: AccountTransactionChannel.wallet,
        })
      } else if (action === 'lock') {
        await WalletLedgerService.lock({
          actorUserId: user.id,
          targetUserId: payload.userId,
          amount: payload.amount,
          description: payload.description,
          idempotencyKey: payload.idempotencyKey,
          channel: AccountTransactionChannel.system,
        })
      } else {
        await WalletLedgerService.unlock({
          actorUserId: user.id,
          targetUserId: payload.userId,
          amount: payload.amount,
          description: payload.description,
          idempotencyKey: payload.idempotencyKey,
          channel: AccountTransactionChannel.system,
        })
      }
    } catch (error: unknown) {
      const message = error instanceof WalletError ? error.message : `${action} failed.`
      return this.accountActionResponse(ctx, false, message)
    }

    const activity =
      action === 'revert'
        ? ActivityActions.walletRevert
        : action === 'lock'
          ? ActivityActions.walletLock
          : ActivityActions.walletUnlock

    await ActivityLogService.log({
      userId: user.id,
      action: activity,
      description: `${action} ${formatPaise(payload.amount)} for user #${payload.userId}`,
      meta: { targetUserId: payload.userId, amount: payload.amount },
      request: ctx.request,
    })

    return this.accountActionResponse(ctx, true, `Balance ${action}ed successfully.`)
  }

  private async favoriteUsersFor(actorId: number) {
    const favorites = await AccountFavorite.query()
      .where('user_id', actorId)
      .orderBy('created_at', 'asc')
    if (favorites.length === 0) {
      return []
    }

    const ids = favorites.map((favorite) => favorite.favoriteUserId)
    const users = await User.query()
      .whereIn('id', ids)
      .preload('roles', (q) => q.where('is_hidden', false))

    return users.map((user) => ({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleName: user.roles[0]?.name ?? null,
      isFavorite: true,
    }))
  }
}
