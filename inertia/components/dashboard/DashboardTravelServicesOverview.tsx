import { Link } from '@inertiajs/react'
import { DashboardTravelServiceItem } from '~/components/dashboard/DashboardTravelServiceItem'
import type { TravelServiceToggleKey } from '~/hooks/use_travel_service_toggle'

export type TravelServiceOverviewRow = {
  key: TravelServiceToggleKey
  label: string
  enabled: boolean
  disabledReason: string | null
}

export type TravelServicesOverviewProps = {
  services: TravelServiceOverviewRow[]
  canUpdate: boolean
  presets: string[]
}

const SERVICE_COPY: Record<TravelServiceToggleKey, { description: string; icon: string }> = {
  flight: { description: 'Search, quote, and checkout for flight bookings.', icon: '✈' },
  hotel: { description: 'Search, rooms, and checkout for hotel bookings.', icon: '🏨' },
  bus: { description: 'Search, seat select, and checkout for bus bookings.', icon: '🚌' },
  transfer: { description: 'Search and checkout for transfer bookings.', icon: '🚐' },
  insurance: { description: 'Search and checkout for insurance bookings.', icon: '🛡' },
}

export default function DashboardTravelServicesOverview({
  overview,
}: {
  overview: TravelServicesOverviewProps
}) {
  const offCount = overview.services.filter((row) => !row.enabled).length

  return (
    <section className="dashboard-travel-services" aria-label="Travel services">
      <div className="dashboard-travel-services__head">
        <div className="dashboard-travel-services__intro">
          <div>
            <h2 className="dashboard-travel-services__title">Travel services</h2>
            <p className="dashboard-travel-services__subtitle">
              {offCount > 0
                ? `${offCount} service${offCount === 1 ? '' : 's'} off platform-wide`
                : 'All services enabled'}
            </p>
          </div>
        </div>
        <Link
          href="/admin/system-settings/travel-services"
          className="dash-btn dash-btn--secondary dash-btn--xs dashboard-travel-services__manage"
        >
          Manage
        </Link>
      </div>

      <ul className="dashboard-travel-services__list">
        {overview.services.map((row) => (
          <DashboardTravelServiceItem
            key={row.key}
            serviceKey={row.key}
            label={row.label}
            description={SERVICE_COPY[row.key].description}
            icon={SERVICE_COPY[row.key].icon}
            enabled={row.enabled}
            disabledReason={row.disabledReason}
            canUpdate={overview.canUpdate}
            presets={overview.presets}
          />
        ))}
      </ul>
    </section>
  )
}
