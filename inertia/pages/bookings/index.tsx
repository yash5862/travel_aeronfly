import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Link } from '@inertiajs/react'

type BookingRow = {
  id: number
  reference: string
  route: string
  status: string
  amount: string
}

export default function BookingsIndex({ bookings }: { bookings: BookingRow[] }) {
  return (
    <>
      <Head title="Bookings" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Bookings' }]}
        title="Bookings"
        info={
          <p className="travel-page-subtitle">
            Ticketed, awaiting, cancel pending, cancelled, and failed bookings.
          </p>
        }
      >
      <DataTable
        data={bookings}
        emptyMessage="No bookings yet"
        columns={[
          {
            key: 'reference',
            header: 'Reference',
            render: (row) => <Link href={`/bookings/${row.id}`}>{row.reference}</Link>,
          },
          { key: 'route', header: 'Route' },
          { key: 'status', header: 'Status' },
          { key: 'amount', header: 'Amount', align: 'right' },
        ]}
      />
      </AdminListPage>
    </>
  )
}
