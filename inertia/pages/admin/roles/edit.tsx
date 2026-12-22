import { AdminFormPage } from '~/components/admin/AdminFormPage'
import { FormCard, FormActions, DashboardButton } from '~/components/forms'
import { PermissionCheckboxGrid } from '~/components/permissions/PermissionCheckboxGrid'
import '~/css/rbac_users.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

export default function AdminRolesEdit({
  role,
  permissionCatalog,
}: {
  role: {
    id: number
    name: string
    permissions: string[]
    isProtected: boolean
  }
  permissionCatalog: Array<{ key: string; description: string }>
}) {
  return (
    <>
      <Head title={`Edit ${role.name}`} />
      <AdminFormPage
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Roles', href: '/admin/roles' },
          { label: role.name },
        ]}
      >
        <FormCard title={role.name} description="Choose the permissions this role holds.">
          <Form action={`/admin/roles/${role.id}`} method="put">
            <PermissionCheckboxGrid
              catalog={permissionCatalog}
              selected={role.permissions}
              disabled={role.isProtected}
            />
            <FormActions>
              <DashboardButton type="submit" disabled={role.isProtected}>
                Save
              </DashboardButton>
              <Link href="/admin/roles">Back</Link>
            </FormActions>
          </Form>
        </FormCard>
      </AdminFormPage>
    </>
  )
}
