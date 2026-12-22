import { Head } from '@inertiajs/react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/members.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

export default function AdminPermissionsIndex({
  grouped,
}: {
  grouped: Record<string, Array<{ key: string; description: string; roles: string[] }>>
  roles: Array<{ id: number; name: string }>
}) {
  return (
    <>
      <Head title="Permissions" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Permissions' }]}
        title="Permissions"
      >
        {Object.entries(grouped).map(([domain, entries]) => (
          <div key={domain} className="profile-card">
            <h2 className="profile-card__title">{domain}</h2>
            {entries.map((entry) => (
              <p key={entry.key}>
                {entry.description}
                {entry.roles.length > 0 ? ` · ${entry.roles.join(', ')}` : ''}
              </p>
            ))}
          </div>
        ))}
      </AdminListPage>
    </>
  )
}
