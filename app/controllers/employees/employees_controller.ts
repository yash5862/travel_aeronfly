import type { HttpContext } from '@adonisjs/core/http'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { applyMemberListSearch } from '#helpers/members/member_list_search'
import { serializeMemberRow } from '#helpers/members/serialize_member'
import { employeeTierFromPathSegment } from '#constants/members/employee_tiers'
import { MEMBERS_PAGE_SIZE } from '#constants/members/members_pagination'
import { permissions } from '#start/permissions'
import Account from '#models/account'
import { coerceWalletPaise } from '#helpers/wallet/paise'

export default class EmployeesController {
  private hierarchy = new UserHierarchyService()

  async create({ request, response }: HttpContext) {
    const role =
      String(request.input('role', 'operation_supervisor')).trim() || 'operation_supervisor'
    return response.redirect().toPath(`/members/create?role=${encodeURIComponent(role)}`)
  }

  async tier(ctx: HttpContext) {
    const tier = employeeTierFromPathSegment(String(ctx.params.tierPath ?? ''))
    if (!tier) {
      return ctx.response.redirect().toPath('/dashboard')
    }

    const actor = ctx.auth.getUserOrFail()
    const page = Math.max(1, Number(ctx.request.input('page', 1)) || 1)
    const searchQuery = String(ctx.request.input('q', '')).trim()
    const access = await permissions.createAccessFor(actor)

    let query = this.hierarchy.roleTierListQuery(tier.slug, actor)
    query = applyMemberListSearch(query, searchQuery)
    const paginated = await query.paginate(page, MEMBERS_PAGE_SIZE)
    const showWallet = access.allows('account.viewMemberBalance')
    const walletRows = showWallet
      ? await Account.query().whereIn(
          'user_id',
          paginated.all().map((user) => user.id)
        )
      : []
    const balances = Object.fromEntries(
      walletRows.map((account) => [account.userId, coerceWalletPaise(account.balance)])
    )

    return ctx.inertia.render('members/tier', {
      title: `${tier.label}s`,
      pathSegment: tier.pathSegment,
      listBasePath: '/employees',
      membersReadOnly: true,
      actorId: actor.id,
      canExport: access.allows('employee.export'),
      canCreate: access.allows('employee.create'),
      createHref: `/members/create?role=${tier.slug}`,
      showWalletColumn: showWallet,
      showDownlineSummaryAction: false,
      filters: { q: searchQuery, page },
      members: {
        data: paginated.all().map((user) =>
          serializeMemberRow(user, {
            walletBalance: balances[user.id] ?? null,
            parentName: user.parent?.fullName ?? user.parent?.email ?? null,
          })
        ),
        meta: paginated.getMeta(),
      },
    })
  }

  async exportTier(ctx: HttpContext) {
    const tier = employeeTierFromPathSegment(String(ctx.params.tierPath ?? ''))
    if (!tier) {
      return ctx.response.redirect().toPath('/dashboard')
    }

    const actor = ctx.auth.getUserOrFail()
    const users = await this.hierarchy.roleTierListQuery(tier.slug, actor).limit(5000)
    const lines = ['Name,Email,Phone,Role,Status']
    for (const user of users) {
      const row = serializeMemberRow(user)
      lines.push(
        [row.fullName ?? '', row.email, row.phone ?? '', row.roleName ?? '', row.status]
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(',')
      )
    }

    ctx.response.header('Content-Type', 'text/csv; charset=utf-8')
    ctx.response.header('Content-Disposition', `attachment; filename="${tier.pathSegment}.csv"`)
    return ctx.response.send(lines.join('\n'))
  }
}
