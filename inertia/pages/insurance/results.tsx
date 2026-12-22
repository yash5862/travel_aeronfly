import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type SearchView = {
  id: number
  status: string
  errorMessage: string | null
  results: Array<{ token: string; fareLabel: string }>
}

export default function InsuranceResults({ search }: { search: SearchView }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  return (
    <>
      <Head title="Insurance results" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Insurance results' }]}
        title="Insurance results"
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {search.errorMessage ? <p className="travel-note">{search.errorMessage}</p> : null}
      <div className="travel-result-list">
        {search.results.map((row) => (
          <article key={row.token} className="travel-result">
            <div>
              <strong>Plan token {row.token}</strong>
              <p>{row.fareLabel}</p>
            </div>
            <Form action={`/insurance/searches/${search.id}/checkout`} method="post" className="travel-search-form">
              <input type="hidden" name="token" value={row.token} />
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
                Gender
                <select name="gender" className="auth-form__input" defaultValue="M">
                  <option value="M">M</option>
                  <option value="F">F</option>
                </select>
              </label>
              <label className="travel-field">
                Date of birth
                <input name="dob" type="date" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Mobile
                <input name="mobile" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Email
                <input name="email" type="email" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Address
                <input name="addressLine1" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                City
                <input name="city" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Country code
                <input name="countryCode" className="auth-form__input" defaultValue="IND" required />
              </label>
              <label className="travel-field">
                Pincode
                <input name="pincode" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Destination
                <input name="destination" className="auth-form__input" required />
              </label>
              <label className="travel-field">
                Passport country
                <input name="passportCountry" className="auth-form__input" defaultValue="IN" required />
              </label>
              <label className="travel-field">
                Beneficiary title
                <input name="beneficiaryTitle" className="auth-form__input" defaultValue="Mrs" required />
              </label>
              <label className="travel-field">
                Beneficiary name
                <input name="beneficiaryFullName" className="auth-form__input" required />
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
