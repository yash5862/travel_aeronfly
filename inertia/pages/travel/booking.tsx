import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type BookingView = {
  id: number
  status: string
  reference: string
  vendorBookingId: string | null
  fareLabel: string
  errorMessage: string | null
  confirmedRefundLabel: string | null
  canReconcile: boolean
  canCancel: boolean
  canPollCancel: boolean
  basePath: string
}

export default function TravelBookingShow({
  product,
  booking,
}: {
  product: string
  booking: BookingView
}) {
  const { flash } = usePage<{ flash?: { error?: string; success?: string } }>().props
  return (
    <>
      <Head title={`${product} booking`} />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: `${product} booking` }]}
        title={`${product} ${booking.reference}`}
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
          <div className="travel-stat__label">Amount</div>
          <div className="travel-stat__value">{booking.fareLabel}</div>
        </div>
        <div className="travel-stat">
          <div className="travel-stat__label">Vendor booking</div>
          <div className="travel-stat__value">{booking.vendorBookingId ?? 'Not assigned'}</div>
        </div>
      </div>
      {booking.status === 'awaiting' ? (
        <p className="travel-note">
          Booking result is unknown. The wallet debit stays until reconcile proves the outcome.
        </p>
      ) : null}
      {booking.status === 'cancel_pending' ? (
        <p className="travel-note">
          Cancel is pending. The wallet debit stays until the vendor confirms a refund amount.
        </p>
      ) : null}
      {booking.confirmedRefundLabel ? (
        <p className="travel-note">Confirmed refund {booking.confirmedRefundLabel}</p>
      ) : null}
      {booking.errorMessage ? <p className="travel-note">{booking.errorMessage}</p> : null}
      {booking.canReconcile ? (
        <Form action={`${booking.basePath}/${booking.id}/reconcile`} method="post" className="travel-actions">
          <button type="submit" className="dash-btn dash-btn--primary">
            Reconcile booking
          </button>
        </Form>
      ) : null}
      {booking.canCancel ? (
        <Form action={`${booking.basePath}/${booking.id}/cancel`} method="post" className="travel-cancel-form">
          <label className="travel-field">
            Remarks
            <input name="remarks" className="auth-form__input" required />
          </label>
          <button type="submit" className="dash-btn dash-btn--primary">
            Cancel booking
          </button>
        </Form>
      ) : null}
      {booking.canPollCancel ? (
        <Form action={`${booking.basePath}/${booking.id}/cancel-status`} method="post" className="travel-actions">
          <button type="submit" className="dash-btn dash-btn--primary">
            Check cancel status
          </button>
        </Form>
      ) : null}
      </div>
      </AdminListPage>
    </>
  )
}
