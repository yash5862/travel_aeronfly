import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { Guard } from '~/utils/permissions'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

type BookingRow = {
  id: number
  reference: string
  route: string
  status: string
  amount: string
  pnr: string
  createdAt: string
}

type Filters = {
  status: string
  dateFrom: string
  dateTo: string
  reference: string
}

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'initiated', label: 'Initiated' },
  { value: 'awaiting', label: 'Awaiting' },
  { value: 'ticketed', label: 'Ticketed' },
  { value: 'cancel_pending', label: 'Cancel pending' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' },
]

function exportHref(filters: Filters) {
  const params = new URLSearchParams()
  if (filters.status) params.set('status', filters.status)
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters.dateTo) params.set('dateTo', filters.dateTo)
  if (filters.reference) params.set('reference', filters.reference)
  const query = params.toString()
  return query ? `/reports/flights/export?${query}` : '/reports/flights/export'
}

export default function FlightReports({
  bookings,
  filters,
  canExport,
}: {
  bookings: BookingRow[]
  filters: Filters
  canExport: boolean
}) {
  return (
    <>
      <Head title="Flight reports" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Flight reports' }]}
        title="Flight reports"
        info={
          <p className="travel-page-subtitle">
            Booking status, route, amount in rupees, and PNR. Amounts stay paise in storage.
          </p>
        }
      >
      <Form action="/reports/flights" method="get" className="travel-report-filters">
        <label className="travel-field">
          Status
          <select name="status" className="auth-form__input" defaultValue={filters.status}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="travel-field">
          From
          <input
            name="dateFrom"
            type="date"
            className="auth-form__input"
            defaultValue={filters.dateFrom}
          />
        </label>
        <label className="travel-field">
          To
          <input name="dateTo" type="date" className="auth-form__input" defaultValue={filters.dateTo} />
        </label>
        <label className="travel-field">
          Reference
          <input
            name="reference"
            className="auth-form__input"
            defaultValue={filters.reference}
            placeholder="Checkout reference"
          />
        </label>
        <div className="travel-report-filters__actions">
          <button type="submit" className="dash-btn dash-btn--primary">
            Filter
          </button>
          {canExport ? (
            <Guard for="report.flight.export">
              <a href={exportHref(filters)} className="dash-btn">
                Export CSV
              </a>
            </Guard>
          ) : null}
        </div>
      </Form>

      <DataTable
        data={bookings}
        emptyMessage="No flight bookings match these filters"
        columns={[
          {
            key: 'reference',
            header: 'Reference',
            render: (row) => <Link href={`/bookings/${row.id}`}>{row.reference}</Link>,
          },
          { key: 'route', header: 'Route' },
          { key: 'status', header: 'Status' },
          { key: 'amount', header: 'Amount', align: 'right' },
          { key: 'pnr', header: 'PNR' },
          { key: 'createdAt', header: 'Created' },
        ]}
      />
      </AdminListPage>
    </>
  )
}
