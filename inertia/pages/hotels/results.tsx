import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Room = { reservationCode: string; roomName: string; totalPaise: number | null }
type SearchView = {
  id: number
  status: string
  errorMessage: string | null
  checkinDate: string
  checkoutDate: string
  results: Array<{ hotelCode: string; hotelName: string; address: string; fareLabel: string }>
  rooms: Room[]
  hotelCode: string
  fareLabel: string | null
}

export default function HotelResults({ search }: { search: SearchView }) {
  const { flash } = usePage<{ flash?: { error?: string; success?: string } }>().props
  return (
    <>
      <Head title="Hotel results" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Hotel results' }]}
        title="Hotel results"
        info={
          <p className="travel-page-subtitle">
            {search.checkinDate} to {search.checkoutDate} · {search.status}
          </p>
        }
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {flash?.success ? <p className="travel-note">{flash.success}</p> : null}
      {search.errorMessage ? <p className="travel-note">{search.errorMessage}</p> : null}
      {search.status === 'ops_visible' ? (
        <Form action={`/hotels/searches/${search.id}/poll`} method="post" className="travel-actions">
          <button type="submit" className="dash-btn dash-btn--primary">
            Poll stored trace id
          </button>
        </Form>
      ) : null}
      <div className="travel-result-list">
        {search.results.map((row) => (
          <article key={row.hotelCode} className="travel-result">
            <div>
              <strong>{row.hotelName}</strong>
              <p>{row.address}</p>
            </div>
            <div className="travel-result__fare">
              <strong>{row.fareLabel}</strong>
              <Form action={`/hotels/searches/${search.id}/rooms`} method="post">
                <input type="hidden" name="hotelCode" value={row.hotelCode} />
                <button type="submit" className="dash-btn dash-btn--primary">
                  Room details
                </button>
              </Form>
            </div>
          </article>
        ))}
      </div>
      {search.rooms.length > 0 ? (
        <div className="travel-result-list">
          {search.rooms.map((room) => (
            <article key={room.reservationCode} className="travel-result">
              <div>
                <strong>{room.roomName}</strong>
              </div>
              <Form action={`/hotels/searches/${search.id}/prebook`} method="post">
                <input type="hidden" name="hotelCode" value={search.hotelCode} />
                <input type="hidden" name="reservationCode" value={room.reservationCode} />
                <button type="submit" className="dash-btn dash-btn--primary">
                  Pre-book
                </button>
              </Form>
            </article>
          ))}
        </div>
      ) : null}
      {search.fareLabel ? (
        <Form action={`/hotels/searches/${search.id}/checkout`} method="post" className="travel-search-form">
          <p className="travel-note">Quoted fare {search.fareLabel}. Wallet debit happens before book.</p>
          <label className="travel-field">
            Title
            <input name="title" className="auth-form__input" defaultValue="Mr" required />
          </label>
          <label className="travel-field">
            First name
            <input name="firstName" className="auth-form__input" required />
          </label>
          <label className="travel-field">
            Last name
            <input name="lastName" className="auth-form__input" required />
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
            City
            <input name="city" className="auth-form__input" required />
          </label>
          <label className="travel-field">
            State
            <input name="state" className="auth-form__input" required />
          </label>
          <label className="travel-field">
            Pincode
            <input name="pincode" className="auth-form__input" required />
          </label>
          <button type="submit" className="dash-btn dash-btn--primary">
            Debit and book
          </button>
        </Form>
      ) : null}
      </div>
      </AdminListPage>
    </>
  )
}
