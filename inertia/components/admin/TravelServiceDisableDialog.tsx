import { useEffect, useState } from 'react'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'

type TravelServiceDisableDialogProps = {
  open: boolean
  title: string
  presets: readonly string[]
  loading?: boolean
  error?: string | null
  onConfirm: (reason: string) => void
  onCancel: () => void
}

export function TravelServiceDisableDialog({
  open,
  title,
  presets,
  loading = false,
  error = null,
  onConfirm,
  onCancel,
}: TravelServiceDisableDialogProps) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (open) {
      setReason('')
    }
  }, [open])

  const trimmed = reason.trim()
  const canConfirm = trimmed.length > 0

  return (
    <ConfirmDialog
      open={open}
      title={title}
      message="This reason is shown when the service is off. Keep it to one or two lines."
      wide
      confirmLabel="Turn off"
      variant="danger"
      loading={loading}
      confirmDisabled={!canConfirm}
      onConfirm={() => onConfirm(trimmed)}
      onCancel={onCancel}
    >
      <div className="payment-service-disable-dialog">
        <div
          className="payment-service-disable-dialog__presets"
          role="group"
          aria-label="Suggested reasons"
        >
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`payment-service-disable-dialog__preset${reason === preset ? ' payment-service-disable-dialog__preset--active' : ''}`}
              onClick={() => setReason(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
        <label
          className="payment-service-disable-dialog__field"
          htmlFor="travel-service-disable-reason"
        >
          <span className="payment-service-disable-dialog__label">Reason</span>
          <textarea
            id="travel-service-disable-reason"
            className="payment-service-disable-dialog__input"
            rows={3}
            maxLength={240}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Outside business hours"
          />
        </label>
        {error ? <p className="payment-service-disable-dialog__error">{error}</p> : null}
      </div>
    </ConfirmDialog>
  )
}
