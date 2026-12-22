import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import AccountTransaction from '#models/account_transaction'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { applyMemberListSearch } from '#helpers/members/member_list_search'
import { serializeMemberRow, primaryVisibleRole } from '#helpers/members/serialize_member'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import { formatPaise } from '#helpers/money/paise'
import { permissions } from '#start/permissions'
import { MEMBER_LEDGER_PAGE_SIZE } from '#constants/members/members_pagination'
import {
  canViewWalletLockedBreakdown,
  walletBalancePayloadForViewer,
} from '#helpers/wallet/wallet_locked_visibility'

export default class MemberAccountLedgersController {
  private hierarchy = new UserHierarchyService()

  async index({ inertia, auth, request }: HttpContext) {
    const actor = auth.getUserOrFail()
    const q = String(request.input('q', '')).trim()
    const actorRole = await this.hierarchy.primaryRole(actor)
    let query = this.hierarchy.membersSearchQuery(
      actor,
      actorRole?.hierarchyLevel ?? 99,
      await this.hierarchy.isSuperAdmin(actor),
      actorRole
    )
    query = applyMemberListSearch(
      query.preload('roles', (roles) => roles.where('is_hidden', false)),
      q
    )
    const users = q.length >= 2 ? await query.limit(25) : []

    return inertia.render('members/member_ledger_lookup', {
      q,
      members: users.map((user) => serializeMemberRow(user)),
    })
  }

  async show({ inertia, auth, params, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const targetId = Number(params.id)
    if (!(await this.hierarchy.canAccessMember(actor, targetId))) {
      return response.redirect().toPath('/forbidden')
    }

    const target = await User.query()
      .where('id', targetId)
      .preload('roles', (q) => q.where('is_hidden', false))
      .firstOrFail()
    const wallet = await WalletLedgerService.getOrCreate(targetId)
    const access = await permissions.createAccessFor(actor)
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const transactions = await AccountTransaction.query()
      .where((builder) => {
        builder.where('from_user_id', targetId).orWhere('to_user_id', targetId)
      })
      .orderBy('id', 'desc')
      .paginate(page, MEMBER_LEDGER_PAGE_SIZE)

    return inertia.render('members/member_ledger', {
      member: {
        id: target.id,
        fullName: target.fullName,
        email: target.email,
        roleName: primaryVisibleRole(target)?.name ?? null,
      },
      account: walletBalancePayloadForViewer(wallet, canViewWalletLockedBreakdown(access)),
      canExport: access.allows('account.exportMemberLedger'),
      transactions: {
        data: transactions.all().map((row) => ({
          id: row.id,
          type: row.type,
          channel: row.channel,
          amountLabel: formatPaise(coerceWalletPaise(row.amount)),
          description: row.description,
          createdAt: row.createdAt.toISO(),
        })),
        meta: transactions.getMeta(),
      },
    })
  }

  async export({ auth, params, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const targetId = Number(params.id)
    if (!(await this.hierarchy.canAccessMember(actor, targetId))) {
      return response.redirect().toPath('/forbidden')
    }

    const rows = await AccountTransaction.query()
      .where((builder) => {
        builder.where('from_user_id', targetId).orWhere('to_user_id', targetId)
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
    response.header('Content-Disposition', `attachment; filename="member-${targetId}-ledger.csv"`)
    return response.send(lines.join('\n'))
  }
}
