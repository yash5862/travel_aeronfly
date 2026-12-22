import { TravelServiceDisableDialog } from '~/components/admin/TravelServiceDisableDialog'
import {
  useTravelServiceToggle,
  type TravelServiceToggleKey,
} from '~/hooks/use_travel_service_toggle'

type TravelServiceToggleRowProps = {
  serviceKey: TravelServiceToggleKey
  title: string
  description: string
  enabled: boolean
  disabledReason?: string | null
  presets: readonly string[]
  canUpdate?: boolean
}

export function TravelServiceToggleRow({
  serviceKey,
  title,
  description,
  enabled,
  disabledReason = null,
  presets,
  canUpdate = false,
}: TravelServiceToggleRowProps) {
  const { disableDialogOpen, saving, handleToggle, closeDisableDialog, confirmDisable } =
    useTravelServiceToggle(serviceKey, canUpdate)

  return (
    <>
      <article
        className={[
          'payment-service-toggle-card',
          !enabled ? 'payment-service-toggle-card--off' : '',
          saving ? 'payment-service-toggle-card--saving' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <label className="payment-active-field payment-service-toggle-card__switch">
          <span className="payment-active-field__copy">
            <span className="payment-service-toggle-card__title-row">
              <span className="payment-active-field__title">{title}</span>
              <span
                className={`payment-service-toggle-card__badge${enabled ? ' payment-service-toggle-card__badge--on' : ' payment-service-toggle-card__badge--off'}`}
              >
                {enabled ? 'On' : 'Off'}
              </span>
              {saving ? <span className="payment-service-toggle-card__saving">Saving…</span> : null}
            </span>
            <span className="payment-active-field__desc">{description}</span>
          </span>
          <input
            type="checkbox"
            checked={enabled}
            disabled={!canUpdate || saving}
            onChange={(event) => handleToggle(event.target.checked)}
            className="payment-active-field__input"
          />
          <span className="payment-active-field__switch" aria-hidden>
            <span className="payment-active-field__switch-track">
              <span className="payment-active-field__switch-thumb" />
            </span>
          </span>
        </label>

        {!enabled && disabledReason ? (
          <div className="payment-service-toggle-card__reason">
            <span className="payment-service-toggle-card__reason-label">Banner reason</span>
            <p className="payment-service-toggle-card__reason-text">{disabledReason}</p>
          </div>
        ) : null}
      </article>

      <TravelServiceDisableDialog
        open={disableDialogOpen}
        title={`Turn off ${title}`}
        presets={presets}
        loading={saving}
        onConfirm={confirmDisable}
        onCancel={closeDisableDialog}
      />
    </>
  )
}
