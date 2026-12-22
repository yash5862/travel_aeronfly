import { useEffect, useState } from 'react'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'

const MIN_REASON_LENGTH = 10

type AccountStatusMode = 'deactivate' | 'reactivate' | 'lock' | 'unlock'

type AccountStatusConfirmDialogProps = {
  open: boolean
  mode: AccountStatusMode
  subjectName: string
  loading?: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
}

function copyFor(mode: AccountStatusMode, subjectName: string) {
  switch (mode) {
    case 'deactivate':
      return {
        title: 'Deactivate account?',
        message: `${subjectName} will be deactivated immediately. They will be signed out and will not be able to log in until an administrator reactivates their account.`,
        confirmLabel: 'Yes, deactivate',
        reasonLabel: 'Reason for deactivation',
        reasonPlaceholder: 'Explain why this account is being deactivated (required)…',
        variant: 'danger' as const,
      }
    case 'lock':
      return {
        title: 'Lock account?',
        message: `${subjectName} will be locked immediately. They will be signed out and will not be able to log in until an administrator unlocks their account.`,
        confirmLabel: 'Yes, lock account',
        reasonLabel: 'Reason for locking',
        reasonPlaceholder: 'Explain why this account is being locked (required)…',
        variant: 'danger' as const,
      }
    case 'unlock':
      return {
        title: 'Unlock account?',
        message: `${subjectName} will be able to sign in again once unlocked.`,
        confirmLabel: 'Yes, unlock account',
        reasonLabel: 'Reason for unlocking',
        reasonPlaceholder: 'Explain why this account is being unlocked (required)…',
        variant: 'primary' as const,
      }
    case 'reactivate':
      return {
        title: 'Reactivate account?',
        message: `${subjectName} will be able to sign in again once reactivated.`,
        confirmLabel: 'Yes, reactivate',
        reasonLabel: 'Reason for reactivation',
        reasonPlaceholder: 'Explain why this account is being reactivated (required)…',
        variant: 'primary' as const,
      }
  }
}

export function AccountStatusConfirmDialog({
  open,
  mode,
  subjectName,
  loading = false,
  onConfirm,
  onCancel,
}: AccountStatusConfirmDialogProps) {
  const [reason, setReason] = useState('')
  const copy = copyFor(mode, subjectName)
  const trimmedReason = reason.trim()
  const reasonValid = trimmedReason.length >= MIN_REASON_LENGTH

  useEffect(() => {
    if (!open) setReason('')
  }, [open])

  return (
    <ConfirmDialog
      open={open}
      wide
      title={copy.title}
      message={copy.message}
      confirmLabel={copy.confirmLabel}
      variant={copy.variant}
      loading={loading}
      confirmDisabled={!reasonValid}
      onConfirm={() => onConfirm(trimmedReason)}
      onCancel={onCancel}
    >
      <label className="dash-confirm__field" htmlFor="account-status-reason">
        <span className="dash-confirm__field-label">{copy.reasonLabel}</span>
        <textarea
          id="account-status-reason"
          className="dash-confirm__textarea"
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={copy.reasonPlaceholder}
          disabled={loading}
          maxLength={500}
        />
        <span className="dash-confirm__field-hint">
          {reasonValid
            ? `${trimmedReason.length}/500 characters`
            : `At least ${MIN_REASON_LENGTH} characters required (${trimmedReason.length}/${MIN_REASON_LENGTH})`}
        </span>
      </label>
    </ConfirmDialog>
  )
}
