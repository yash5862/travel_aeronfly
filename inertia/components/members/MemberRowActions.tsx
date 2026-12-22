import { Guard } from '~/utils/permissions'
import { usePage, Link } from '@inertiajs/react'

const MEMBER_PROFILE_ACCESS_PERMISSIONS = [
  'member.view',
  'member.update',
  'member.reset2fa',
  'member.resetTpin',
] as const

const MEMBER_LIST_WALLET_VIEW_PERMISSIONS = [
  'account.downlineView',
  'account.viewMemberBalance',
] as const

type MemberRowActionsProps = {
  memberId: number
  memberName: string
  isDeactivated?: boolean
  isLocked?: boolean
  childCount?: number
  showDownline?: boolean
  isSelf?: boolean
  onOpenWallet?: (memberId: number) => void
  onOpenDownlineSummary?: (memberId: number) => void
  onOpenDownline?: () => void
  onOpenPermissions?: () => void
  onLock?: () => void
  onUnlock?: () => void
  onDeactivate: () => void
  onReactivate: () => void
}

export function MemberRowActions({
  memberId,
  memberName,
  isDeactivated = false,
  isLocked = false,
  childCount = 0,
  showDownline = false,
  isSelf = false,
  onOpenWallet,
  onOpenDownlineSummary,
  onOpenDownline,
  onOpenPermissions,
  onLock,
  onUnlock,
  onDeactivate,
  onReactivate,
}: MemberRowActionsProps) {
  const { props } = usePage<{ userPermissions?: string[] }>()
  const canEditMember = ['member.update', 'member.reset2fa', 'member.resetTpin'].some((key) =>
    (props.userPermissions ?? []).includes(key)
  )
  const actionBtn = (variant: string) =>
    `dash-btn dash-btn--xs member-action-btn member-action-btn--${variant}`

  return (
    <div className="dash-table-actions member-row-actions">
      {!isSelf && (
        <Guard for={[...MEMBER_PROFILE_ACCESS_PERMISSIONS]}>
          <Link href={`/members/${memberId}/edit`} className={actionBtn('edit')}>
            {canEditMember ? 'Edit' : 'View'}
          </Link>
        </Guard>
      )}
      {!isSelf && !isDeactivated && (
        <Guard for={[...MEMBER_LIST_WALLET_VIEW_PERMISSIONS]}>
          {onOpenWallet ? (
            <button type="button" className={actionBtn('wallet')} onClick={() => onOpenWallet(memberId)}>
              Wallet
            </button>
          ) : null}
        </Guard>
      )}
      {!isSelf && onOpenPermissions && (
        <Guard for="admin:permission.view">
          <button type="button" className={actionBtn('permissions')} onClick={onOpenPermissions}>
            Permissions
          </button>
        </Guard>
      )}
      {showDownline && childCount > 0 && onOpenDownline && (
        <button type="button" className={actionBtn('downline')} onClick={onOpenDownline}>
          Downline
        </button>
      )}
      {onOpenDownlineSummary && (
        <Guard for="account.viewMemberDownlineSummary">
          <button
            type="button"
            className={actionBtn('downline-summary')}
            onClick={() => onOpenDownlineSummary(memberId)}
          >
            Downline summary
          </button>
        </Guard>
      )}
      {!isSelf && isLocked && onUnlock && (
        <Guard for="member.unlock">
          <button
            type="button"
            className={actionBtn('unlock')}
            onClick={onUnlock}
            aria-label={`Unlock ${memberName}`}
          >
            Unlock
          </button>
        </Guard>
      )}
      {!isSelf && !isDeactivated && !isLocked && onLock && (
        <Guard for="member.lock">
          <button
            type="button"
            className={actionBtn('lock')}
            onClick={onLock}
            aria-label={`Lock ${memberName}`}
          >
            Lock
          </button>
        </Guard>
      )}
      {!isSelf && (
        <Guard for="member.deactivate">
          {isDeactivated ? (
            <button
              type="button"
              className={actionBtn('reactivate')}
              onClick={onReactivate}
              aria-label={`Reactivate ${memberName}`}
            >
              Reactivate
            </button>
          ) : (
            <button
              type="button"
              className={actionBtn('deactivate')}
              onClick={onDeactivate}
              aria-label={`Deactivate ${memberName}`}
            >
              Deactivate
            </button>
          )}
        </Guard>
      )}
    </div>
  )
}
