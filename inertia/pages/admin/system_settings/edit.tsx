import { usePage } from '@inertiajs/react'
import { SystemSettingsPage } from '~/components/admin/SystemSettingsPage'
import { FormCard, FormInput, FormStack, FormActions, DashboardButton } from '~/components/forms'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form } from '@inertiajs/react'

type Supplier = {
  configured: boolean
  host: string | null
  hostError: string | null
  hasClientId: boolean
  hasClientSecret: boolean
}

export default function SystemSettingsEdit({
  canUpdate,
  supplier,
  minimumAccountBalancePaise,
}: {
  canUpdate: boolean
  supplier: Supplier
  minimumAccountBalancePaise: number
}) {
  const { url } = usePage()
  const currentPath = typeof url === 'string' ? url.split('?')[0] : '/admin/system-settings'
  const minimumRupees = (minimumAccountBalancePaise / 100).toFixed(2)

  return (
    <>
      <Head title="System settings" />
      <SystemSettingsPage
        currentPath={currentPath}
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'System settings', href: '/admin/system-settings' },
          { label: 'General' },
        ]}
      >
        <FormCard title="General" description="Platform-wide rules applied to every account.">
          <Form action="/admin/system-settings" method="put">
            <FormStack>
              <FormInput
                label="Minimum account balance (rupees)"
                name="minimumAccountBalanceRupees"
                defaultValue={minimumRupees}
                disabled={!canUpdate}
              />
              {canUpdate ? (
                <FormActions>
                  <DashboardButton type="submit">Save</DashboardButton>
                </FormActions>
              ) : null}
            </FormStack>
          </Form>
        </FormCard>

        <FormCard title="AeronFly supplier">
          <p>{supplier.configured ? 'Configured' : 'Not configured'}</p>
          <p>Host: {supplier.host ?? 'blocked'}</p>
          <p>Client id {supplier.hasClientId ? '••••••••••••' : 'Not set'}</p>
          <p>Client secret {supplier.hasClientSecret ? 'on file' : 'missing'}</p>
          <p>Secrets are never shown here. Save credentials on the AeronFly settings page.</p>
        </FormCard>
      </SystemSettingsPage>
    </>
  )
}
