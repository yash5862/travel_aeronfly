import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type SearchView = {
  id: number
  originId: string
  destinationId: string
  departureDate: string
  status: string
  errorMessage: string | null
  results: Array<{ token: string; travelName: string; busType: string; fareLabel: string }>
  token: string
  seats: Array<{ seatNo: string; status: string }>
  boarding: Array<{ id: string; name: string }>
  dropping: Array<{ id: string; name: string }>
}

export default function BusResults({ search }: { search: SearchView }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  return (
    <>
      <Head title="Bus results" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Bus results' }]}
        title={`${search.originId} to ${search.destinationId}`}
        info={<p className="travel-page-subtitle">{search.departureDate}</p>}
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {search.errorMessage ? <p className="travel-note">{search.errorMessage}</p> : null}
      <div className="travel-result-list">
        {search.results.map((row) => (
          <article key={row.token} className="travel-result">
            <div>
              <strong>{row.travelName}</strong>
              <p>{row.busType}</p>
            </div>
            <div className="travel-result__fare">
              <strong>{row.fareLabel}</strong>
              <Form action={`/buses/searches/${search.id}/select`} method="post">
                <input type="hidden" name="token" value={row.token} />
                <button type="submit" className="dash-btn dash-btn--primary">
                  Seat layout
                </button>
              </Form>
            </div>
          </article>
        ))}
      </div>
      {search.token ? (
        <Form action={`/buses/searches/${search.id}/checkout`} method="post" className="travel-search-form">
          <input type="hidden" name="token" value={search.token} />
          <label className="travel-field">
            Seat
            <select name="seatNo" className="auth-form__input" required>
              {search.seats.map((seat) => (
                <option key={seat.seatNo} value={seat.seatNo}>
                  {seat.seatNo} · {seat.status}
                </option>
              ))}
            </select>
          </label>
          <label className="travel-field">
            Boarding
            <select name="boardingPointId" className="auth-form__input" required>
              {search.boarding.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.name}
                </option>
              ))}
            </select>
          </label>
          <label className="travel-field">
            Dropping
            <select name="droppingPointId" className="auth-form__input" required>
              {search.dropping.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.name}
                </option>
              ))}
            </select>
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
            Age
            <input name="age" type="number" defaultValue={30} className="auth-form__input" />
          </label>
          <label className="travel-field">
            Email
            <input name="email" type="email" className="auth-form__input" required />
          </label>
          <label className="travel-field">
            Mobile
            <input name="mobile" className="auth-form__input" required />
          </label>
          <label className="travel-field">
            Address
            <input name="address" className="auth-form__input" required />
          </label>
          <button type="submit" className="dash-btn dash-btn--primary">
            Block, debit, and book
          </button>
        </Form>
      ) : null}
      </div>
      </AdminListPage>
    </>
  )
}
