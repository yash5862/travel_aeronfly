import { usePage } from '@inertiajs/react'
import { SystemSettingsPage } from '~/components/admin/SystemSettingsPage'
import { FormCard } from '~/components/forms'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head } from '@inertiajs/react'

type Supplier = {
  configured: boolean
  host: string | null
  hostError: string | null
  hasClientId: boolean
  hasClientSecret: boolean
}

type Launch = {
  ready: boolean
  statusLabel: 'Ready' | 'Not ready'
  host: string | null
  hostError: string | null
  hostIsUat: boolean
  credentialsPresent: boolean
  hasClientId: boolean
  hasClientSecret: boolean
  productionBlocked: boolean
  vendorQuestionsOpen: boolean
  reasons: string[]
}

export default function SystemSettingsLaunchReadiness({
  supplier,
  launch,
}: {
  supplier: Supplier
  launch: Launch
}) {
  const { url } = usePage()
  const currentPath =
    typeof url === 'string' ? url.split('?')[0] : '/admin/system-settings/launch-readiness'

  return (
    <>
      <Head title="Launch readiness" />
      <SystemSettingsPage
        currentPath={currentPath}
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'System settings', href: '/admin/system-settings' },
          { label: 'Launch readiness' },
        ]}
      >
        <FormCard title="Launch readiness">
          <p>Status: {launch.statusLabel}</p>
          <p>Host: {launch.host ?? supplier.host ?? 'blocked'}</p>
          <p>Credentials: {launch.credentialsPresent ? 'Present' : 'Missing'}</p>
          <p>Production blocked: {launch.productionBlocked ? 'Yes' : 'No'}</p>
          <p>Vendor questions: {launch.vendorQuestionsOpen ? 'Open' : 'Answered'}</p>
          {launch.hostError ? <p>{launch.hostError}</p> : null}
          {launch.reasons.length > 0 ? <p>{launch.reasons.join(' ')}</p> : null}
        </FormCard>
      </SystemSettingsPage>
    </>
  )
}
