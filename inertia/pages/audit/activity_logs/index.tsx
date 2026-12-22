import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { Pagination } from '~/components/ui/Pagination'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form } from '@inertiajs/react'

type LogRow = {
  id: number
  action: string
  description: string
  createdAt: string | null
  actorName: string
  actorEmail: string | null
}

export default function ActivityLogsIndex({
  filters,
  logs,
}: {
  filters: { action: string; period: string; user: string }
  logs: {
    data: LogRow[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
}) {
  return (
    <>
      <Head title="Activity logs" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Activity logs' }]}
        title="Activity logs"
        count={logs.meta.total}
        stickySlot={
          <Form action="/audit/activity-logs" method="get" className="profile-form">
            <select name="period" defaultValue={filters.period} className="profile-form__input">
              <option value="24h">Last 24 hours</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All</option>
            </select>
            <input className="profile-form__input" name="user" defaultValue={filters.user} placeholder="Actor" />
            <input className="profile-form__input" name="action" defaultValue={filters.action} placeholder="Action" />
            <button type="submit" className="dash-btn dash-btn--secondary">
              Filter
            </button>
          </Form>
        }
      >
        <DataTable
          data={logs.data}
          emptyMessage="No activity yet"
          columns={[
            { key: 'createdAt', header: 'When' },
            { key: 'actorName', header: 'Actor' },
            { key: 'action', header: 'Action' },
            { key: 'description', header: 'Description' },
          ]}
        />
        <Pagination
          meta={logs.meta}
          baseUrl="/audit/activity-logs"
          params={{ period: filters.period, user: filters.user, action: filters.action }}
        />
      </AdminListPage>
    </>
  )
}
