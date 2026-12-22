import { useEffect, useState } from 'react'
import { BaseDrawer } from '~/components/ui/BaseDrawer'
import { MemberRowActions } from '~/components/members/MemberRowActions'
import '~/css/members.css'

export type DownlineMember = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
  childCount: number
  isLocked?: boolean
  isDeactivated?: boolean
}

export function MemberDownlineDrawer({
  memberId,
  memberName,
  actorId,
  membersReadOnly,
  showWallet,
  showDownlineSummary,
  onClose,
  onOpenWallet,
  onOpenDownlineSummary,
  onOpenPermissions,
  onLock,
  onUnlock,
  onDeactivate,
  onReactivate,
  onOpenNested,
}: {
  memberId: number
  memberName: string
  actorId: number
  membersReadOnly: boolean
  showWallet: boolean
  showDownlineSummary: boolean
  onClose: () => void
  onOpenWallet: (id: number) => void
  onOpenDownlineSummary: (id: number, name: string) => void
  onOpenPermissions: (row: DownlineMember) => void
  onLock: (row: DownlineMember) => void
  onUnlock: (row: DownlineMember) => void
  onDeactivate: (row: DownlineMember) => void
  onReactivate: (row: DownlineMember) => void
  onOpenNested: (row: DownlineMember) => void
}) {
  const [rows, setRows] = useState<DownlineMember[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch(`/members/tree/${memberId}/children.json`, { headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then((payload: { data?: DownlineMember[] }) => {
        if (!cancelled) setRows(payload.data ?? [])
      })
      .catch(() => {
        if (!cancelled) setRows([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [memberId])

  return (
    <BaseDrawer open onClose={onClose} ariaLabel={`Downline — ${memberName}`}>
      <div className="base-drawer__header">
        <h2 className="base-drawer__title">Downline — {memberName}</h2>
      </div>
      <div className="base-drawer__body">
        {loading ? <p>Loading downline…</p> : null}
        {!loading && rows.length === 0 ? <p>No members in this downline.</p> : null}
        {rows.map((row) => (
          <div key={row.id} className="members-tree-browse__row">
            <div>
              <div className="members-tree-browse__name">{row.fullName ?? row.email}</div>
              <div className="members-tree-browse__meta">
                {row.roleName ?? 'Member'}
                {row.isLocked ? ' · Locked' : ''}
                {row.isDeactivated ? ' · Deactivated' : ''}
              </div>
            </div>
            {!membersReadOnly ? (
              <MemberRowActions
                memberId={row.id}
                memberName={row.fullName ?? row.email}
                isDeactivated={row.isDeactivated}
                isLocked={row.isLocked}
                childCount={row.childCount}
                showDownline
                isSelf={row.id === actorId}
                onOpenWallet={showWallet ? onOpenWallet : undefined}
                onOpenDownlineSummary={
                  showDownlineSummary
                    ? (id) => onOpenDownlineSummary(id, row.fullName ?? row.email)
                    : undefined
                }
                onOpenPermissions={() => onOpenPermissions(row)}
                onOpenDownline={() => onOpenNested(row)}
                onLock={() => onLock(row)}
                onUnlock={() => onUnlock(row)}
                onDeactivate={() => onDeactivate(row)}
                onReactivate={() => onReactivate(row)}
              />
            ) : null}
          </div>
        ))}
      </div>
    </BaseDrawer>
  )
}
