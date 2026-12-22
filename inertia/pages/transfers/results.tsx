import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type SearchView = {
  id: number
  countryCode: string
  destinationId: string
  pickupDate: string
  status: string
  errorMessage: string | null
  results: Array<{ token: string; vehicleId: string; vehicleType: string; fareLabel: string }>
}

export default function TransferResults({ search }: { search: SearchView }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  return (
    <>
      <Head title="Transfer results" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Transfer results' }]}
        title="Transfer results"
        info={
          <p className="travel-page-subtitle">
            {search.countryCode} · {search.destinationId} · {search.pickupDate}
          </p>
        }
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {search.errorMessage ? <p className="travel-note">{search.errorMessage}</p> : null}
      <div className="travel-result-list">
        {search.results.map((row) => (
          <article key={`${row.token}-${row.vehicleId}`} className="travel-result">
            <div>
              <strong>{row.vehicleType}</strong>
              <p>{row.fareLabel}</p>
            </div>
            <Form action={`/transfers/searches/${search.id}/checkout`} method="post" className="travel-search-form">
              <input type="hidden" name="token" value={row.token} />
              <input type="hidden" name="vehicleId" value={row.vehicleId} />
              <label className="travel-field">
                Title
                <input name="title" className="auth-form__input" defaultValue="Mr" required />
              </label>
              <label className="travel-field">
                First name
                <input name="fname" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Last name
                <input name="lname" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Mobile
                <input name="mobile" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                PAN
                <input name="pan" className="auth-form__input" />
              </label>
              <label className="travel-field">
                Pickup description
                <input name="pickupDescription" className="auth-form__input" />
              </label>
              <button type="submit" className="dash-btn dash-btn--primary">
                Debit, book, and confirm
              </button>
            </Form>
          </article>
        ))}
      </div>
      </div>
      </AdminListPage>
    </>
  )
}
