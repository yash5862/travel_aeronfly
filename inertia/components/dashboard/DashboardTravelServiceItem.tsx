import { TravelServiceDisableDialog } from '~/components/admin/TravelServiceDisableDialog'
import {
  useTravelServiceToggle,
  type TravelServiceToggleKey,
} from '~/hooks/use_travel_service_toggle'

type DashboardTravelServiceItemProps = {
  serviceKey: TravelServiceToggleKey
  label: string
  description: string
  icon: string
  enabled: boolean
  disabledReason: string | null
  canUpdate: boolean
  presets: readonly string[]
}

export function DashboardTravelServiceItem({
  serviceKey,
  label,
  description,
  icon,
  enabled,
  disabledReason,
  canUpdate,
  presets,
}: DashboardTravelServiceItemProps) {
  const { disableDialogOpen, saving, handleToggle, closeDisableDialog, confirmDisable } =
    useTravelServiceToggle(serviceKey, canUpdate, {
      reloadOnly: ['travelServicesOverview'],
    })

  return (
    <>
      <li
        className={[
          'dashboard-travel-services__item',
          !enabled ? 'dashboard-travel-services__item--off' : '',
          saving ? 'dashboard-travel-services__item--saving' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="dashboard-travel-services__icon" aria-hidden>
          {icon}
        </span>

        <div className="dashboard-travel-services__body">
          <span className="dashboard-travel-services__item-label">{label}</span>
          <span className="dashboard-travel-services__item-description">{description}</span>
          {!enabled && disabledReason ? (
            <span className="dashboard-travel-services__item-reason" title={disabledReason}>
              {disabledReason}
            </span>
          ) : null}
        </div>

        <div className="dashboard-travel-services__aside">
          <span
            className={`dashboard-travel-services__badge${enabled ? ' dashboard-travel-services__badge--on' : ' dashboard-travel-services__badge--off'}`}
          >
            {enabled ? 'On' : 'Off'}
          </span>

          {canUpdate ? (
            <label className="dashboard-travel-services__switch" aria-label={`Toggle ${label}`}>
              <input
                type="checkbox"
                checked={enabled}
                disabled={saving}
                onChange={(event) => handleToggle(event.target.checked)}
                className="dashboard-travel-services__switch-input"
              />
              <span className="dashboard-travel-services__switch-track" aria-hidden>
                <span className="dashboard-travel-services__switch-thumb" />
              </span>
            </label>
          ) : null}
        </div>
      </li>

      <TravelServiceDisableDialog
        open={disableDialogOpen}
        title={`Turn off ${label}`}
        presets={presets}
        loading={saving}
        onConfirm={confirmDisable}
        onCancel={closeDisableDialog}
      />
    </>
  )
}
