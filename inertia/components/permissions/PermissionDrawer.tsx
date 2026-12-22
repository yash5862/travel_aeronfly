import { useCallback, useMemo, useState } from 'react'
import { BaseDrawer } from '~/components/ui/BaseDrawer'
import '~/css/permission_drawer.css'

export type PermissionOption = {
  key: string
  description: string
}

type PermissionDrawerProps = {
  open: boolean
  onClose: () => void
  mode: 'view' | 'edit'
  onModeChange?: (mode: 'view' | 'edit') => void
  roleName?: string
  rolePermissions: string[]
  userName?: string
  grantedPermissions?: string[]
  deniedPermissions?: string[]
  permissionCatalog: PermissionOption[]
  canEdit?: boolean
  onSave?: (data: { granted: string[]; denied: string[] }) => void
  onRestore?: () => void
}

export function PermissionDrawer({
  open,
  onClose,
  mode,
  onModeChange,
  roleName,
  rolePermissions,
  userName,
  grantedPermissions = [],
  deniedPermissions = [],
  permissionCatalog,
  canEdit = false,
  onSave,
  onRestore,
}: PermissionDrawerProps) {
  const [localDenied, setLocalDenied] = useState<Set<string>>(new Set(deniedPermissions))
  const [localGranted, setLocalGranted] = useState<string[]>(grantedPermissions)

  const resetLocalState = useCallback(() => {
    setLocalDenied(new Set(deniedPermissions))
    setLocalGranted([...grantedPermissions])
  }, [deniedPermissions, grantedPermissions])

  const handleModeChange = (newMode: 'view' | 'edit') => {
    resetLocalState()
    onModeChange?.(newMode)
  }

  const catalogByKey = useMemo(
    () => Object.fromEntries(permissionCatalog.map((entry) => [entry.key, entry])),
    [permissionCatalog]
  )
  const rolePermsSet = useMemo(() => new Set(rolePermissions), [rolePermissions])
  const availableToGrant = permissionCatalog.filter(
    (entry) => !rolePermsSet.has(entry.key) && !localGranted.includes(entry.key)
  )

  const title = `Permissions — ${userName ?? 'Member'}`

  return (
    <BaseDrawer open={open} onClose={onClose} ariaLabel={title} className="perm-drawer">
      <div className="base-drawer__header perm-drawer__header">
        <div className="perm-drawer__header-main">
          <span className="perm-drawer__title">{title}</span>
          {roleName ? <span className="perm-drawer__subtitle">Role: {roleName}</span> : null}
        </div>
        {canEdit ? (
          <div className="perm-drawer__tabs">
            <button
              type="button"
              className={`perm-drawer__tab${mode === 'view' ? ' perm-drawer__tab--active' : ''}`}
              onClick={() => handleModeChange('view')}
            >
              View
            </button>
            <button
              type="button"
              className={`perm-drawer__tab${mode === 'edit' ? ' perm-drawer__tab--active' : ''}`}
              onClick={() => handleModeChange('edit')}
            >
              Edit
            </button>
          </div>
        ) : null}
      </div>

      <div className="base-drawer__body">
        <section className="perm-drawer__section">
          <div className="perm-drawer__section-header">
            <span className="perm-drawer__section-title">Role permissions</span>
            <span className="perm-drawer__section-count">{rolePermissions.length}</span>
          </div>
          <div className="perm-drawer__section-body">
            {rolePermissions.map((key) => {
              const denied = mode === 'edit' ? localDenied.has(key) : deniedPermissions.includes(key)
              return (
                <label key={key} className="perm-drawer__row">
                  {mode === 'edit' ? (
                    <input
                      type="checkbox"
                      checked={!denied}
                      onChange={(event) => {
                        setLocalDenied((prev) => {
                          const next = new Set(prev)
                          if (event.target.checked) next.delete(key)
                          else next.add(key)
                          return next
                        })
                      }}
                    />
                  ) : null}
                  <span>
                    {catalogByKey[key]?.description ?? key}
                    {denied ? ' (denied)' : ''}
                  </span>
                </label>
              )
            })}
          </div>
        </section>

        <section className="perm-drawer__section">
          <div className="perm-drawer__section-header">
            <span className="perm-drawer__section-title">Extra permissions</span>
            <span className="perm-drawer__section-count">
              {(mode === 'edit' ? localGranted : grantedPermissions).length}
            </span>
          </div>
          <div className="perm-drawer__section-body">
            {(mode === 'edit' ? localGranted : grantedPermissions).length === 0 ? (
              <p className="perm-drawer__section-empty">No extra permissions granted.</p>
            ) : (
              (mode === 'edit' ? localGranted : grantedPermissions).map((key) => (
                <div key={key} className="perm-drawer__row">
                  <span>{catalogByKey[key]?.description ?? key}</span>
                  {mode === 'edit' ? (
                    <button
                      type="button"
                      className="dash-btn dash-btn--xs dash-btn--secondary"
                      onClick={() => setLocalGranted((prev) => prev.filter((item) => item !== key))}
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              ))
            )}
            {mode === 'edit' && availableToGrant.length > 0 ? (
              <label className="perm-drawer__row">
                <span>Add permission</span>
                <select
                  className="profile-form__input"
                  defaultValue=""
                  onChange={(event) => {
                    const key = event.target.value
                    if (!key) return
                    setLocalGranted((prev) => [...new Set([...prev, key])])
                    event.target.value = ''
                  }}
                >
                  <option value="">Choose…</option>
                  {availableToGrant.map((entry) => (
                    <option key={entry.key} value={entry.key}>
                      {entry.description}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
        </section>
      </div>

      {mode === 'edit' ? (
        <div className="base-drawer__footer">
          {onRestore ? (
            <button type="button" className="perm-drawer__restore-btn" onClick={onRestore}>
              Restore to role defaults
            </button>
          ) : null}
          <button type="button" className="dash-btn dash-btn--secondary dash-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="dash-btn dash-btn--primary dash-btn--sm"
            onClick={() => onSave?.({ granted: localGranted, denied: [...localDenied] })}
          >
            Save
          </button>
        </div>
      ) : null}
    </BaseDrawer>
  )
}
