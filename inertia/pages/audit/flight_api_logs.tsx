import { Head } from '@inertiajs/react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { Pagination } from '~/components/ui/Pagination'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

type LogRow = {
  id: number
  endpoint: string
  clientReferenceId: string | null
  traceId: string | null
  httpStatus: number | null
  durationMs: number | null
  outcome: string
  createdAt: string | null
}

export default function FlightApiLogs({
  logs,
}: {
  logs: {
    data: LogRow[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
}) {
  return (
    <>
      <Head title="Flight API logs" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Flight API logs' }]}
        title="Flight API logs"
        count={logs.meta.total}
        info={<p className="travel-note">AeronFly calls with secrets removed.</p>}
      >
        <DataTable
          data={logs.data}
          emptyMessage="No flight API calls yet"
          columns={[
            { key: 'createdAt', header: 'When' },
            { key: 'endpoint', header: 'Endpoint' },
            { key: 'outcome', header: 'Outcome' },
            { key: 'httpStatus', header: 'HTTP', align: 'right' },
            { key: 'clientReferenceId', header: 'Reference' },
            { key: 'traceId', header: 'Trace' },
          ]}
        />
        <Pagination meta={logs.meta} baseUrl="/audit/flight-api-logs" />
      </AdminListPage>
    </>
  )
}
