import type { HttpContext } from '@adonisjs/core/http'
import AccountStatusAuditLog from '#models/account_status_audit_log'
import User from '#models/user'
import {
  ACCOUNT_STATUS_AUDIT_ACTION_LABELS,
  ACCOUNT_STATUS_AUDIT_ACTIONS,
  type AccountStatusAuditAction,
} from '#constants/system/account_status'
import { ACCOUNT_STATUS_HISTORY_PAGE_SIZE } from '#constants/members/members_pagination'
import { applyMemberListSearch } from '#helpers/members/member_list_search'
import { serializeMemberRow } from '#helpers/members/serialize_member'

function parseAction(value: unknown): AccountStatusAuditAction | null {
  if (
    typeof value === 'string' &&
    ACCOUNT_STATUS_AUDIT_ACTIONS.includes(value as AccountStatusAuditAction)
  ) {
    return value as AccountStatusAuditAction
  }
  return null
}

export default class AccountStatusHistoryController {
  async index({ inertia, request }: HttpContext) {
    const memberId = Number(request.input('memberId', 0)) || null
    const action = parseAction(request.input('action'))
    const q = String(request.input('q', '')).trim()
    const page = Math.max(1, Number(request.input('page', 1)) || 1)

    const matchedUsers =
      q.length >= 2
        ? await applyMemberListSearch(
            User.query().preload('roles', (roles) => roles.where('is_hidden', false)),
            q
          ).limit(10)
        : []
    const searchResults = matchedUsers.map((user) => serializeMemberRow(user))

    const selectedMember = memberId
      ? await User.query()
          .where('id', memberId)
          .preload('roles', (roles) => roles.where('is_hidden', false))
          .first()
      : null

    let events = {
      data: [] as Array<{
        id: number
        action: string
        actionLabel: string
        reason: string
        createdAt: string | null
        actor: { id: number; email: string; fullName: string | null } | null
      }>,
      meta: { total: 0, perPage: ACCOUNT_STATUS_HISTORY_PAGE_SIZE, currentPage: 1, lastPage: 1 },
    }

    if (selectedMember) {
      const query = AccountStatusAuditLog.query()
        .preload('actor')
        .where('user_id', selectedMember.id)
        .orderBy('created_at', 'asc')
      if (action) {
        query.where('action', action)
      }
      const paginated = await query.paginate(page, ACCOUNT_STATUS_HISTORY_PAGE_SIZE)
      events = {
        data: paginated.all().map((row) => ({
          id: row.id,
          action: row.action,
          actionLabel:
            ACCOUNT_STATUS_AUDIT_ACTION_LABELS[row.action as AccountStatusAuditAction] ??
            row.action,
          reason: row.reason,
          createdAt: row.createdAt.toISO(),
          actor: row.actor
            ? {
                id: row.actor.id,
                email: row.actor.email,
                fullName: row.actor.fullName,
              }
            : null,
        })),
        meta: paginated.getMeta(),
      }
    }

    return inertia.render('audit/account_status_history/index', {
      q,
      searchResults,
      selectedMember: selectedMember ? serializeMemberRow(selectedMember) : null,
      events,
      filters: { memberId: selectedMember?.id ?? null, action },
    })
  }
}
