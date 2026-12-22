import { Head, router } from '@inertiajs/react'
import { FormEvent, useState } from 'react'
import { AdminFormPage } from '~/components/admin/AdminFormPage'
import { FormCard, FormStack, FormInput, FormActions, DashboardButton } from '~/components/forms'
import '~/css/members.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

function csrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

export default function MembersCreate({
  role,
  returnPath,
  canGrantCreateAdmin,
}: {
  role: { id: number; name: string; slug: string }
  returnPath: string
  canGrantCreateAdmin: boolean
}) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [canCreateAdmin, setCanCreateAdmin] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [setupPath, setSetupPath] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setProcessing(true)
    setErrors({})
    const response = await fetch('/members/store.json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-XSRF-TOKEN': csrfToken(),
      },
      body: JSON.stringify({
        roleSlug: role.slug,
        fullName,
        email,
        phone,
        canCreateAdmin,
      }),
    })
    const payload = (await response.json()) as {
      member?: { setupPath?: string }
      errors?: Record<string, string>
    }
    setProcessing(false)
    if (!response.ok) {
      setErrors(payload.errors ?? { form: 'Could not create member.' })
      return
    }
    setSetupPath(payload.member?.setupPath ?? null)
  }

  return (
    <>
      <Head title={`Create ${role.name}`} />
      <AdminFormPage
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Members', href: returnPath },
          { label: `Create ${role.name}` },
        ]}
      >
        <FormCard
          title={`Create ${role.name}`}
          description="Invite a new account. They set a password from the link."
        >
          <form onSubmit={(event) => void submit(event)}>
            <FormStack>
              <FormInput
                label="Full name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                error={errors.fullName}
              />
              <FormInput
                label="Email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={errors.email}
              />
              <FormInput
                label="Mobile"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={errors.phone}
              />
              {canGrantCreateAdmin ? (
                <label className="profile-form__label">
                  <input
                    type="checkbox"
                    checked={canCreateAdmin}
                    onChange={(event) => setCanCreateAdmin(event.target.checked)}
                  />{' '}
                  Allow this admin to create admins
                </label>
              ) : null}
              {errors.form ? <p className="profile-form__error">{errors.form}</p> : null}
              {setupPath ? (
                <p className="travel-note">
                  Invite created. Set-password path: <a href={setupPath}>{setupPath}</a>
                </p>
              ) : null}
              <FormActions>
                <DashboardButton type="submit" loading={processing}>
                  Create
                </DashboardButton>
                <DashboardButton type="button" variant="secondary" onClick={() => router.visit(returnPath)}>
                  Back
                </DashboardButton>
              </FormActions>
            </FormStack>
          </form>
        </FormCard>
      </AdminFormPage>
    </>
  )
}
