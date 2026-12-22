import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form, Link } from '@inertiajs/react'

type PassengerView = {
  id: number
  name: string
  type: string
  ticket: string | null
}

type BookingView = {
  id: number
  status: string
  reference: string
  pnr: string | null
  vendorBookingId: string | null
  fareLabel: string
  errorMessage: string | null
  origin: string
  destination: string
  departureDate: string
  debitTransactionId: number | null
  refundTransactionId: number | null
  cancellationChargesLabel: string | null
  quotedRefundLabel: string | null
  confirmedRefundLabel: string | null
  cancelRequestId: string | null
  passengers: PassengerView[]
  canReconcile: boolean
  canCancel: boolean
  canPollCancel: boolean
}

export default function BookingShow({ booking }: { booking: BookingView }) {
  const { flash } = usePage<{ flash?: { error?: string; success?: string } }>().props

  return (
    <>
      <Head title="Booking" />
      <AdminListPage
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Bookings', href: '/bookings' },
          { label: booking.reference },
        ]}
        title={`Booking ${booking.reference}`}
        info={
          <p className="travel-page-subtitle">
            {booking.origin} to {booking.destination} · {booking.departureDate}
          </p>
        }
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {flash?.success ? <p className="travel-note">{flash.success}</p> : null}
      <div className="travel-stat-grid">
        <div className="travel-stat">
          <div className="travel-stat__label">Status</div>
          <div className="travel-stat__value">{booking.status}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">PNR</div>
          <div className="travel-stat__value">{booking.pnr ?? 'Not issued'}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">Amount</div>
          <div className="travel-stat__value">{booking.fareLabel}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">Vendor booking</div>
          <div className="travel-stat__value">{booking.vendorBookingId ?? 'Not assigned'}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">Debit ledger</div>
          <div className="travel-stat__value">{booking.debitTransactionId ?? 'None'}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">Refund ledger</div>
          <div className="travel-stat__value">{booking.refundTransactionId ?? 'None'}</div>
        </div>
        {booking.cancellationChargesLabel ? (
          <div className="travel-stat">
            <div className="travel-stat__label">Cancellation charges</div>
            <div className="travel-stat__value">{booking.cancellationChargesLabel}</div>
          </div>
        ) : null}
        {booking.quotedRefundLabel ? (
          <div className="travel-stat">
            <div className="travel-stat__label">Quoted refund</div>
            <div className="travel-stat__value">{booking.quotedRefundLabel}</div>
          </div>
        ) : null}
        {booking.confirmedRefundLabel ? (
          <div className="travel-stat">
            <div className="travel-stat__label">Confirmed refund</div>
            <div className="travel-stat__value">{booking.confirmedRefundLabel}</div>
          </div>
        ) : null}
      </div>
      {booking.status === 'awaiting' ? (
        <p className="travel-note">
          Ticket result is unknown. The wallet debit stays until reconcile proves the ticket
          outcome.
        </p>
      ) : null}
      {booking.status === 'cancel_pending' ? (
        <p className="travel-note">
          Cancel is pending. The wallet debit stays until the vendor confirms a refund amount.
          {booking.cancelRequestId ? ` Cancel request ${booking.cancelRequestId}.` : ''}
        </p>
      ) : null}
      {booking.quotedRefundLabel && booking.status === 'ticketed' ? (
        <p className="travel-note">
          The quoted refund is not a wallet credit. Cancel still keeps the debit until the vendor
          confirms a refund amount.
        </p>
      ) : null}
      {booking.errorMessage ? <p className="travel-note">{booking.errorMessage}</p> : null}
      <DataTable
        data={booking.passengers}
        emptyMessage="No passengers stored"
        columns={[
          { key: 'name', header: 'Passenger' },
          { key: 'type', header: 'Type' },
          {
            key: 'ticket',
            header: 'Ticket',
            render: (row) => row.ticket ?? 'Not issued',
          },
        ]}
      />
      {booking.canReconcile ? (
        <Form action={`/bookings/${booking.id}/reconcile`} method="post" className="travel-actions">
          {({ processing }: { processing: boolean }) => (
            <button type="submit" className="dash-btn dash-btn--primary" disabled={processing}>
              {processing ? 'Reconciling...' : 'Reconcile booking'}
            </button>
          )}
        </Form>
      ) : null}
      {booking.canCancel ? (
        <>
          <Form
            action={`/bookings/${booking.id}/cancellation-charges`}
            method="post"
            className="travel-actions"
          >
            {({ processing }: { processing: boolean }) => (
              <button type="submit" className="dash-btn dash-btn--primary" disabled={processing}>
                {processing ? 'Quoting charges...' : 'Get cancellation charges'}
              </button>
            )}
          </Form>
          <Form action={`/bookings/${booking.id}/cancel`} method="post" className="travel-cancel-form">
            {({ processing }: { processing: boolean }) => (
              <>
                <label className="travel-field">
                  Reason
                  <input name="reason" className="auth-form__input" required />
                </label>
                <label className="travel-field">
                  Remarks
                  <input name="remarks" className="auth-form__input" required />
                </label>
                <button type="submit" className="dash-btn dash-btn--primary" disabled={processing}>
                  {processing ? 'Cancelling...' : 'Cancel booking'}
                </button>
              </>
            )}
          </Form>
        </>
      ) : null}
      {booking.canPollCancel ? (
        <Form
          action={`/bookings/${booking.id}/cancel-status`}
          method="post"
          className="travel-actions"
        >
          {({ processing }: { processing: boolean }) => (
            <button type="submit" className="dash-btn dash-btn--primary" disabled={processing}>
              {processing ? 'Checking cancel status...' : 'Check cancel status'}
            </button>
          )}
        </Form>
      ) : null}
      <p className="travel-note">
        <Link href="/bookings">Back to bookings</Link>
      </p>
      </div>
      </AdminListPage>
    </>
  )
}
