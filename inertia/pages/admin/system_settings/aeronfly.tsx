import { usePage } from '@inertiajs/react'
import { SystemSettingsPage } from '~/components/admin/SystemSettingsPage'
import { FormCard, FormInput, FormStack, FormActions, DashboardButton } from '~/components/forms'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form } from '@inertiajs/react'

type SlotStatus = {
  slot: 'uat' | 'production'
  hasClientId: boolean
  hasClientSecret: boolean
  clientIdDisplay: string
  secretPlaceholder: string | null
}

type Supplier = {
  configured: boolean
  host: string | null
  hostError: string | null
  hasClientId: boolean
  hasClientSecret: boolean
}

type RelayStatus = {
  enabled: boolean
  host: string | null
  secretConfigured: boolean
  clientEnabled: boolean
  serverEnabled: boolean
}

function CredentialCard({
  title,
  slot,
  status,
  canUpdate,
}: {
  title: string
  slot: 'uat' | 'production'
  status: SlotStatus
  canUpdate: boolean
}) {
  return (
    <FormCard title={title}>
      <p>Client id: {status.clientIdDisplay}</p>
      <p>Client secret {status.hasClientSecret ? 'on file' : 'missing'}</p>
      <p>Secrets are never shown here.</p>
      {canUpdate ? (
        <Form action="/admin/system-settings/aeronfly" method="put">
          <input type="hidden" name="slot" value={slot} />
          <FormStack>
            <FormInput
              label="Client id"
              name="clientId"
              type="password"
              autoComplete="off"
              placeholder={status.hasClientId ? 'Leave blank to keep current client id' : 'Client id'}
            />
            <FormInput
              label="Client secret"
              name="clientSecret"
              type="password"
              autoComplete="new-password"
              placeholder={status.secretPlaceholder ?? 'Client secret'}
            />
            <FormActions>
              <DashboardButton type="submit">Save</DashboardButton>
            </FormActions>
          </FormStack>
        </Form>
      ) : null}
    </FormCard>
  )
}

export default function SystemSettingsAeronfly({
  canUpdate,
  activeEnvironment,
  productionLocked,
  uat,
  production,
  supplier,
  relay,
}: {
  canUpdate: boolean
  activeEnvironment: 'uat' | 'production'
  productionLocked: boolean
  uat: SlotStatus
  production: SlotStatus
  supplier: Supplier
  relay: RelayStatus
}) {
  const { url } = usePage()
  const currentPath = typeof url === 'string' ? url.split('?')[0] : '/admin/system-settings/aeronfly'

  return (
    <>
      <Head title="AeronFly settings" />
      <SystemSettingsPage
        currentPath={currentPath}
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'System settings', href: '/admin/system-settings' },
          { label: 'AeronFly' },
        ]}
      >
        <FormCard title="Active environment">
          <p>Current host: {supplier.host ?? 'blocked'}</p>
          {supplier.hostError ? <p>{supplier.hostError}</p> : null}
          {productionLocked ? (
            <p>
              Production hosts stay blocked until AERONFLY_ALLOW_PRODUCTION is true. Saving
              production credentials does not enable production calls.
            </p>
          ) : null}
          {canUpdate ? (
            <Form action="/admin/system-settings/aeronfly" method="put">
              <FormStack>
                <label className="profile-form__group">
                  <span className="profile-form__label">Active environment</span>
                  <select
                    name="activeEnvironment"
                    className="profile-form__input"
                    defaultValue={activeEnvironment}
                  >
                    <option value="uat">UAT</option>
                    <option value="production" disabled={productionLocked}>
                      Production
                    </option>
                  </select>
                </label>
                <FormActions>
                  <DashboardButton type="submit">Save environment</DashboardButton>
                </FormActions>
              </FormStack>
            </Form>
          ) : (
            <p>Active environment: {activeEnvironment === 'production' ? 'Production' : 'UAT'}</p>
          )}
        </FormCard>

        <CredentialCard title="UAT credentials" slot="uat" status={uat} canUpdate={canUpdate} />
        <CredentialCard
          title="Production credentials"
          slot="production"
          status={production}
          canUpdate={canUpdate}
        />

        <FormCard title="AeronFly relay">
          <p>
            Local travel can send vendor calls through staging so AeronFly sees one stable IP. Leave
            relay host empty on staging.
          </p>
          <p>Relay {relay.enabled ? 'On' : 'Off'}</p>
          <p>Mode: {relay.clientEnabled ? 'Local client' : relay.serverEnabled ? 'Staging host' : 'Direct'}</p>
          <p>Relay secret {relay.secretConfigured ? 'on file' : 'missing'}</p>
          <p>Secrets are never shown here.</p>
          {canUpdate ? (
            <Form action="/admin/system-settings/aeronfly/relay" method="put">
              <FormStack>
                <label className="profile-form__group">
                  <span className="profile-form__label">Enable relay</span>
                  <input
                    type="checkbox"
                    name="relayEnabled"
                    value="true"
                    defaultChecked={relay.enabled}
                  />
                </label>
                <FormInput
                  label="Relay host"
                  name="relayHost"
                  type="url"
                  defaultValue={relay.host ?? ''}
                  placeholder="https://staging.example.com"
                />
                <p>
                  Host only. Local calls use the fixed path `/api/dev/aeronfly-relay/forward`. Leave
                  empty on staging.
                </p>
                <FormInput
                  label="Relay secret"
                  name="relaySecret"
                  type="password"
                  autoComplete="new-password"
                  placeholder={
                    relay.secretConfigured
                      ? 'Leave blank to keep current secret'
                      : 'Same secret on staging and local'
                  }
                />
                <FormActions>
                  <DashboardButton type="submit">Save relay</DashboardButton>
                </FormActions>
              </FormStack>
            </Form>
          ) : null}
        </FormCard>
      </SystemSettingsPage>
    </>
  )
}
