import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Supplier = { configured: boolean; hostError: string | null; serviceUnavailable?: string | null }

export default function TransferSearch({ supplier }: { supplier: Supplier }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  return (
    <>
      <Head title="Search transfers" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Search transfers' }]}
        title="Search transfers"
        info={
          <p className="travel-page-subtitle">
            Country List response is unpublished. Type the country code and published search fields.
          </p>
        }
      >
      <div className="profile-card">
      {supplier.serviceUnavailable ? (
        <p className="travel-note">{supplier.serviceUnavailable}</p>
      ) : !supplier.configured ? (
        <p className="travel-note">
          {supplier.hostError ??
            'AeronFly credentials are not configured. Search stays closed until client id and secret are set.'}
        </p>
      ) : null}
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      <Form action="/transfers/search" method="post" className="travel-search-form">
        <label className="travel-field">
          Country code
          <input name="countryCode" className="auth-form__input" maxLength={2} required />
        </label>
        <label className="travel-field">
          Destination id
          <input name="destinationId" className="auth-form__input" required />
        </label>
        <label className="travel-field">
          Pickup category
          <input name="pickupCategory" className="auth-form__input" defaultValue="airport" required />
        </label>
        <label className="travel-field">
          Pickup code
          <input name="pickupCode" className="auth-form__input" required />
        </label>
        <label className="travel-field">
          Dropoff category
          <input name="dropoffCategory" className="auth-form__input" defaultValue="accommodation" required />
        </label>
        <label className="travel-field">
          Dropoff code
          <input name="dropoffCode" className="auth-form__input" required />
        </label>
        <label className="travel-field">
          Pickup date
          <input name="pickupDate" type="date" className="auth-form__input" required />
        </label>
        <label className="travel-field">
          Pickup time
          <input name="pickupTime" className="auth-form__input" placeholder="12:30" required />
        </label>
        <label className="travel-field">
          Adults
          <input name="adults" type="number" min={1} defaultValue={1} className="auth-form__input" />
        </label>
        <button type="submit" className="dash-btn dash-btn--primary" disabled={!supplier.configured}>
          Search transfers
        </button>
      </Form>
      </div>
      </AdminListPage>
    </>
  )
}
