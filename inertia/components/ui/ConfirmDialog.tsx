import { useEffect, type ReactNode } from 'react'
import '~/css/dashboard_ui.css'

type ConfirmDialogProps = {
  open: boolean
  title: string
  message?: string
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  loading?: boolean
  confirmDisabled?: boolean
  wide?: boolean
  variant?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  loading = false,
  confirmDisabled = false,
  wide = false,
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="dash-confirm-overlay" role="presentation" onClick={onCancel}>
      <div
        className={`dash-confirm${wide ? ' dash-confirm--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dash-confirm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="dash-confirm-title" className="dash-confirm__title">
          {title}
        </h2>
        {message ? <p className="dash-confirm__message">{message}</p> : null}
        {children ? <div className="dash-confirm__children">{children}</div> : null}
        <div className="dash-confirm__actions">
          <button type="button" className="dash-btn dash-btn--secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`dash-btn ${variant === 'primary' ? 'dash-btn--primary' : 'dash-btn--danger'}`}
            disabled={loading || confirmDisabled}
            onClick={onConfirm}
          >
            {loading ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
