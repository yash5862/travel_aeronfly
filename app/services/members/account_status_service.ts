import type { HttpContext } from '@adonisjs/core/http'
import type User from '#models/user'
import AccountStatusAuditLog from '#models/account_status_audit_log'
import ActivityLogService from '#services/activity/activity_log_service'
import UserSessionService from '#services/auth/user_session_service'
import { ActivityActions, type ActivityAction } from '#constants/activity/activity_actions'
import {
  ACCOUNT_STATUS_AUDIT_ACTION_LABELS,
  type AccountStatusAuditAction,
} from '#constants/system/account_status'
import { AccountStatus, type AccountStatusValue } from '#values/account_status'

type StatusChangeOptions = {
  actor: User
  target: User
  reason: string
  request: HttpContext['request']
}

export default class AccountStatusService {
  private static activityActionFor(auditAction: AccountStatusAuditAction): ActivityAction {
    switch (auditAction) {
      case 'deactivate':
        return ActivityActions.memberDeactivate
      case 'reactivate':
        return ActivityActions.memberReactivate
      case 'lock':
        return ActivityActions.memberLock
      case 'unlock':
        return ActivityActions.memberUnlock
    }
  }

  private static async applyStatusChange(
    target: User,
    nextStatus: AccountStatusValue,
    auditAction: AccountStatusAuditAction,
    actor: User,
    reason: string,
    request: HttpContext['request'],
    revokeSessions: boolean
  ) {
    const previousStatus = target.accountStatus
    target.accountStatus = nextStatus
    await target.save()

    if (revokeSessions) {
      await UserSessionService.revokeAllForUser(target.id)
    }

    await AccountStatusAuditLog.create({
      userId: target.id,
      actorId: actor.id,
      action: auditAction,
      reason,
    })

    await ActivityLogService.log({
      userId: actor.id,
      action: this.activityActionFor(auditAction),
      description: `${ACCOUNT_STATUS_AUDIT_ACTION_LABELS[auditAction]} member ${target.email} — ${reason}`,
      meta: {
        targetId: target.id,
        targetEmail: target.email,
        reason,
        auditAction,
        previousStatus,
        nextStatus,
        actorId: actor.id,
      },
      request,
    })
  }

  static async lock({ actor, target, reason, request }: StatusChangeOptions) {
    if (target.accountStatus === AccountStatus.locked) {
      throw new Error('This account is already locked.')
    }

    await this.applyStatusChange(target, AccountStatus.locked, 'lock', actor, reason, request, true)
  }

  static async unlock({ actor, target, reason, request }: StatusChangeOptions) {
    if (target.accountStatus !== AccountStatus.locked) {
      throw new Error('This account is not locked.')
    }

    await this.applyStatusChange(
      target,
      AccountStatus.active,
      'unlock',
      actor,
      reason,
      request,
      false
    )
  }

  static async deactivate({ actor, target, reason, request }: StatusChangeOptions) {
    if (target.accountStatus === AccountStatus.deactivated) {
      throw new Error('This account is already deactivated.')
    }

    await this.applyStatusChange(
      target,
      AccountStatus.deactivated,
      'deactivate',
      actor,
      reason,
      request,
      true
    )
  }

  static async reactivate({ actor, target, reason, request }: StatusChangeOptions) {
    if (target.accountStatus !== AccountStatus.deactivated) {
      throw new Error('This account is not deactivated.')
    }

    await this.applyStatusChange(
      target,
      AccountStatus.active,
      'reactivate',
      actor,
      reason,
      request,
      false
    )
  }
}
