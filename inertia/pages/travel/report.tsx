import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Link } from '@inertiajs/react'

type BookingRow = {
  id: number
  reference: string
  status: string
  amount: string
  href: string
}

export default function TravelReport({
  product,
  bookings,
}: {
  product: string
  bookings: BookingRow[]
}) {
  return (
    <>
      <Head title={`${product} report`} />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: `${product} bookings` }]}
        title={`${product} bookings`}
      >
      <DataTable
        data={bookings}
        emptyMessage="No bookings yet"
        columns={[
          {
            key: 'reference',
            header: 'Reference',
            render: (row) => <Link href={row.href}>{row.reference}</Link>,
          },
          { key: 'status', header: 'Status' },
          { key: 'amount', header: 'Amount', align: 'right' },
        ]}
      />
      </AdminListPage>
    </>
  )
}
