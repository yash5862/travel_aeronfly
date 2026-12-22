import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import '~/css/rbac_users.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Link } from '@inertiajs/react'

type RoleRow = {
  id: number
  name: string
  hierarchyLevel: number
  roleType: string
  isProtected: boolean
  permissions: string[]
}

export default function AdminRolesIndex({
  roleGroups,
  canEditById,
}: {
  roleGroups: Array<{ key: string; label: string; roles: RoleRow[] }>
  permissionCatalog: Array<{ key: string; description: string }>
  canEditById: Record<number, boolean>
}) {
  const roles = roleGroups.flatMap((group) =>
    group.roles.map((role) => ({ ...role, groupLabel: group.label }))
  )

  return (
    <>
      <Head title="Roles" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Roles' }]}
        title="Roles"
        count={roles.length}
      >
        <DataTable
          data={roles}
          emptyMessage="No roles"
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'groupLabel', header: 'Group' },
            { key: 'roleType', header: 'Type' },
            { key: 'hierarchyLevel', header: 'Level', align: 'right' },
            {
              key: 'id',
              header: '',
              render: (row) =>
                canEditById[row.id] ? <Link href={`/admin/roles/${row.id}/edit`}>Edit</Link> : null,
            },
          ]}
        />
      </AdminListPage>
    </>
  )
}
