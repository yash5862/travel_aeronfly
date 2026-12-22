import { usePage } from '@inertiajs/react'
import { SystemSettingsPage } from '~/components/admin/SystemSettingsPage'
import { FormCard } from '~/components/forms'
import { TravelServiceToggleRow } from '~/components/admin/TravelServiceToggleRow'
import type { TravelServiceToggleKey } from '~/hooks/use_travel_service_toggle'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head } from '@inertiajs/react'

type ServiceRow = {
  key: TravelServiceToggleKey
  label: string
  enabled: boolean
  disabledReason: string | null
}

const DESCRIPTIONS: Record<TravelServiceToggleKey, string> = {
  flight: 'Turn flight search and checkout on or off for everyone.',
  hotel: 'Turn hotel search and checkout on or off for everyone.',
  bus: 'Turn bus search and checkout on or off for everyone.',
  transfer: 'Turn transfer search and checkout on or off for everyone.',
  insurance: 'Turn insurance search and checkout on or off for everyone.',
}

export default function SystemSettingsTravelServices({
  canUpdate,
  services,
  presets,
}: {
  canUpdate: boolean
  services: ServiceRow[]
  presets: string[]
}) {
  const { url } = usePage()
  const currentPath =
    typeof url === 'string' ? url.split('?')[0] : '/admin/system-settings/travel-services'

  return (
    <>
      <Head title="Travel services" />
      <SystemSettingsPage
        currentPath={currentPath}
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'System settings', href: '/admin/system-settings' },
          { label: 'Travel services' },
        ]}
      >
        <FormCard
          title="Travel services"
          description="Off blocks search and checkout for everyone. Retailer Use keys are still required when a service is On."
        >
          <div className="travel-services-settings">
            {services.map((service) => (
              <TravelServiceToggleRow
                key={service.key}
                serviceKey={service.key}
                title={service.label}
                description={DESCRIPTIONS[service.key]}
                enabled={service.enabled}
                disabledReason={service.disabledReason}
                presets={presets}
                canUpdate={canUpdate}
              />
            ))}
          </div>
        </FormCard>
      </SystemSettingsPage>
    </>
  )
}
