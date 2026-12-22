import { useCallback, useState, type ReactNode } from 'react'
import { router, usePage } from '@inertiajs/react'
import { AccountStatusConfirmDialog } from '~/components/ui/AccountStatusConfirmDialog'
import MemberWalletModal from '~/components/wallet/MemberWalletModal'
import MemberDownlineSummaryModal from '~/components/members/MemberDownlineSummaryModal'
import { MemberDownlineDrawer, type DownlineMember } from '~/components/members/MemberDownlineDrawer'
import { PermissionDrawer, type PermissionOption } from '~/components/permissions/PermissionDrawer'
import { MemberRowActions } from '~/components/members/MemberRowActions'

export type ActionMember = {
  id: number
  fullName: string | null
  email: string
  roleName?: string | null
  childCount?: number
  isLocked?: boolean
  isDeactivated?: boolean
}

function displayName(row: Pick<ActionMember, 'fullName' | 'email'>) {
  return row.fullName ?? row.email ?? 'Member'
}

type PermTarget = {
  memberId: number
  memberName: string
  roleName: string
  rolePermissions: string[]
  grantedPermissions: string[]
  deniedPermissions: string[]
  permissionCatalog: PermissionOption[]
}

export function MembersActionSurface({
  actorId,
  membersReadOnly,
  showWallet,
  showDownlineSummary,
  children,
}: {
  actorId: number
  membersReadOnly: boolean
  showWallet: boolean
  showDownlineSummary: boolean
  children: (api: {
    renderActions: (row: ActionMember) => ReactNode
  }) => ReactNode
}) {
  const { props } = usePage<{ userPermissions?: string[] }>()
  const canEditPermissions = (props.userPermissions ?? []).includes('admin:permission.update')
  const [walletMemberId, setWalletMemberId] = useState<number | null>(null)
  const [summaryTarget, setSummaryTarget] = useState<{ id: number; name: string } | null>(null)
  const [downlineStack, setDownlineStack] = useState<Array<{ id: number; name: string }>>([])
  const [permTarget, setPermTarget] = useState<PermTarget | null>(null)
  const [permMode, setPermMode] = useState<'view' | 'edit'>('view')
  const [statusTarget, setStatusTarget] = useState<{
    id: number
    name: string
    mode: 'lock' | 'unlock' | 'deactivate' | 'reactivate'
  } | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)

  const openPermissions = useCallback(async (row: ActionMember) => {
    const response = await fetch(`/admin/members/${row.id}/permissions`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return
    const data = await response.json()
    setPermTarget({
      memberId: row.id,
      memberName: displayName(row),
      roleName: data.roleName ?? row.roleName ?? 'Member',
      rolePermissions: data.rolePermissions ?? [],
      grantedPermissions: data.grantedPermissions ?? [],
      deniedPermissions: data.deniedPermissions ?? [],
      permissionCatalog: data.permissionCatalog ?? [],
    })
    setPermMode('view')
  }, [])

  const renderActions = (row: ActionMember) => {
    if (membersReadOnly) return null
    return (
      <MemberRowActions
        memberId={row.id}
        memberName={displayName(row)}
        isDeactivated={row.isDeactivated}
        isLocked={row.isLocked}
        childCount={row.childCount ?? 0}
        showDownline
        isSelf={row.id === actorId}
        onOpenWallet={showWallet ? setWalletMemberId : undefined}
        onOpenDownlineSummary={
          showDownlineSummary
            ? (id) => setSummaryTarget({ id, name: displayName(row) })
            : undefined
        }
        onOpenPermissions={() => void openPermissions(row)}
        onOpenDownline={() => setDownlineStack([{ id: row.id, name: displayName(row) }])}
        onLock={() => setStatusTarget({ id: row.id, name: displayName(row), mode: 'lock' })}
        onUnlock={() => setStatusTarget({ id: row.id, name: displayName(row), mode: 'unlock' })}
        onDeactivate={() =>
          setStatusTarget({ id: row.id, name: displayName(row), mode: 'deactivate' })
        }
        onReactivate={() =>
          setStatusTarget({ id: row.id, name: displayName(row), mode: 'reactivate' })
        }
      />
    )
  }

  const currentDownline = downlineStack[downlineStack.length - 1] ?? null

  return (
    <>
      {children({ renderActions })}

      {currentDownline ? (
        <MemberDownlineDrawer
          memberId={currentDownline.id}
          memberName={currentDownline.name}
          actorId={actorId}
          membersReadOnly={membersReadOnly}
          showWallet={showWallet}
          showDownlineSummary={showDownlineSummary}
          onClose={() => setDownlineStack([])}
          onOpenWallet={setWalletMemberId}
          onOpenDownlineSummary={(id, name) => setSummaryTarget({ id, name })}
          onOpenPermissions={(row) => void openPermissions(row)}
          onLock={(row) => setStatusTarget({ id: row.id, name: displayName(row), mode: 'lock' })}
          onUnlock={(row) => setStatusTarget({ id: row.id, name: displayName(row), mode: 'unlock' })}
          onDeactivate={(row) =>
            setStatusTarget({ id: row.id, name: displayName(row), mode: 'deactivate' })
          }
          onReactivate={(row) =>
            setStatusTarget({ id: row.id, name: displayName(row), mode: 'reactivate' })
          }
          onOpenNested={(row: DownlineMember) =>
            setDownlineStack((prev) => [...prev, { id: row.id, name: displayName(row) }])
          }
        />
      ) : null}

      {walletMemberId !== null ? (
        <MemberWalletModal
          memberId={walletMemberId}
          onClose={() => setWalletMemberId(null)}
          onSuccess={() => router.reload()}
        />
      ) : null}

      {summaryTarget ? (
        <MemberDownlineSummaryModal
          memberId={summaryTarget.id}
          memberName={summaryTarget.name}
          onClose={() => setSummaryTarget(null)}
        />
      ) : null}

      {permTarget ? (
        <PermissionDrawer
          open
          onClose={() => setPermTarget(null)}
          mode={permMode}
          onModeChange={setPermMode}
          roleName={permTarget.roleName}
          rolePermissions={permTarget.rolePermissions}
          userName={permTarget.memberName}
          grantedPermissions={permTarget.grantedPermissions}
          deniedPermissions={permTarget.deniedPermissions}
          permissionCatalog={permTarget.permissionCatalog}
          canEdit={canEditPermissions}
          onSave={(payload) => {
            router.put(`/admin/members/${permTarget.memberId}/permissions`, payload, {
              onSuccess: () => setPermTarget(null),
            })
          }}
          onRestore={() => {
            router.delete(`/admin/members/${permTarget.memberId}/permissions`, {
              onSuccess: () => setPermTarget(null),
            })
          }}
        />
      ) : null}

      <AccountStatusConfirmDialog
        open={statusTarget !== null}
        mode={statusTarget?.mode ?? 'lock'}
        subjectName={statusTarget?.name ?? ''}
        loading={statusLoading}
        onConfirm={(reason) => {
          if (!statusTarget) return
          setStatusLoading(true)
          router.post(
            `/members/${statusTarget.id}/${statusTarget.mode}`,
            { reason },
            {
              onFinish: () => {
                setStatusLoading(false)
                setStatusTarget(null)
              },
            }
          )
        }}
        onCancel={() => {
          if (!statusLoading) setStatusTarget(null)
        }}
      />
    </>
  )
}
