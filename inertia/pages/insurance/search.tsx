import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Supplier = { configured: boolean; hostError: string | null; serviceUnavailable?: string | null }

export default function InsuranceSearch({ supplier }: { supplier: Supplier }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  return (
    <>
      <Head title="Search insurance" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Search insurance' }]}
        title="Search insurance"
        info={
          <p className="travel-page-subtitle">
            Published search fields only. Response mapping stays on example fields.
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
      <Form action="/insurance/search" method="post" className="travel-search-form">
        <label className="travel-field">
          Category
          <input name="category" className="auth-form__input" defaultValue="Domestic" required />
        </label>
        <label className="travel-field">
          Coverage region
          <input name="coverageRegion" className="auth-form__input" defaultValue="India" required />
        </label>
        <label className="travel-field">
          Plan type
          <input name="planType" className="auth-form__input" defaultValue="single_trip" required />
        </label>
        <label className="travel-field">
          Departure
          <input name="departureDate" type="date" className="auth-form__input" required />
        </label>
        <label className="travel-field">
          Passengers
          <input name="passengerCount" type="number" min={1} defaultValue={1} className="auth-form__input" />
        </label>
        <label className="travel-field">
          Passenger age
          <input name="passengerAge" type="number" min={0} defaultValue={30} className="auth-form__input" />
        </label>
        <button type="submit" className="dash-btn dash-btn--primary" disabled={!supplier.configured}>
          Search insurance
        </button>
      </Form>
      </div>
      </AdminListPage>
    </>
  )
}
