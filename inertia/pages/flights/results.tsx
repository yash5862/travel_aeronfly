import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

type ResultRow = {
  id: string
  token: string
  airlineName: string
  airlineCode: string
  flightNumber: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  duration: string
  stops: number
  refundable: boolean
  fareOption: string
  fareLabel: string
}

type SearchView = {
  id: number
  origin: string
  destination: string
  departureDate: string
  returnDate: string | null
  journeyType: string
  status: string
  errorMessage: string | null
  results: ResultRow[]
}

export default function FlightResults({ search }: { search: SearchView }) {
  return (
    <>
      <Head title="Flight results" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Flight results' }]}
        title={`${search.origin} to ${search.destination}`}
        info={
          <p className="travel-page-subtitle">
            {search.departureDate}
            {search.returnDate ? ` · return ${search.returnDate}` : ''} · {search.journeyType}
          </p>
        }
      >
      <div className="profile-card">
      <p className="travel-note">
        <Link href="/flights">New search</Link>
      </p>
      {search.errorMessage ? <p className="travel-note">{search.errorMessage}</p> : null}
      {search.results.length === 0 && !search.errorMessage ? (
        <p className="travel-note">No flights returned for this search.</p>
      ) : null}
      <div className="travel-result-list">
        {search.results.map((row) => (
          <article key={row.id} className="travel-result">
            <div>
              <strong>
                {row.airlineName} {row.airlineCode} {row.flightNumber}
              </strong>
              <p>
                {row.departureTime} → {row.arrivalTime} · {row.duration || 'Duration unavailable'} ·{' '}
                {row.stops === 0 ? 'Non-stop' : `${row.stops} stop`}
              </p>
              <p>
                {row.fareOption || 'Fare'} · {row.refundable ? 'Refundable' : 'Check fare rules'}
              </p>
            </div>
            <div className="travel-result__fare">
              <strong>{row.fareLabel}</strong>
              <Form action={`/flights/searches/${search.id}/quote`} method="post">
                <input type="hidden" name="token" value={row.token} />
                <button type="submit" className="dash-btn dash-btn--primary">
                  Fare quote
                </button>
              </Form>
            </div>
          </article>
        ))}
      </div>
      </div>
      </AdminListPage>
    </>
  )
}
