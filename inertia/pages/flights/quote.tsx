import { AdminListPage } from '~/components/admin/AdminListPage'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form, Link } from '@inertiajs/react'

type QuoteView = {
  id: number
  status: string
  priceChanged: boolean
  fareLabel: string
  errorMessage: string | null
  fareRules: string
  origin: string
  destination: string
  departureDate: string
  adults: number
  children: number
  infants: number
  passportRequired: boolean
  spendableLabel: string
  bookingId: number | null
}

function passengerSlots(quote: QuoteView) {
  return [
    ...Array.from({ length: quote.adults }, () => 'adult'),
    ...Array.from({ length: quote.children }, () => 'child'),
    ...Array.from({ length: quote.infants }, () => 'infant'),
  ]
}

export default function FlightQuote({ quote }: { quote: QuoteView }) {
  const { flash } = usePage<{ flash?: { error?: string } }>().props
  const slots = passengerSlots(quote)

  return (
    <>
      <Head title="Fare quote" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Fare quote' }]}
        title="Fare quote"
        info={
          <p className="travel-page-subtitle">
            {quote.origin} to {quote.destination} · {quote.departureDate}
          </p>
        }
      >
      <div className="profile-card">
      {flash?.error ? <p className="travel-note">{flash.error}</p> : null}
      {quote.errorMessage ? <p className="travel-note">{quote.errorMessage}</p> : null}
      {quote.priceChanged ? (
        <p className="travel-note">The supplier changed this fare. The quoted amount below is the current quote.</p>
      ) : null}
      <div className="travel-stat">
        <div className="travel-stat__label">Quoted fare</div>
        <div className="travel-stat__value">{quote.fareLabel}</div>
      </div>
      <p className="travel-note">Wallet spendable: {quote.spendableLabel}</p>
      {quote.fareRules ? <p className="travel-note">{quote.fareRules}</p> : null}

      {quote.bookingId ? (
        <p className="travel-note">
          This quote already has a booking. <Link href={`/bookings/${quote.bookingId}`}>Open booking</Link>
        </p>
      ) : quote.status === 'quoted' ? (
        <Form action={`/flights/quotes/${quote.id}/checkout`} method="post" className="travel-passenger-form">
          {({ processing }: { processing: boolean }) => (
            <>
              {slots.map((type, index) => (
                <fieldset key={`${type}-${index}`} className="travel-passenger">
                  <legend>
                    Passenger {index + 1} · {type}
                  </legend>
                  <input type="hidden" name={`passengers[${index}][passengerType]`} value={type} />
                  <label className="travel-field">
                    Title
                    <select name={`passengers[${index}][title]`} className="auth-form__input" defaultValue="Mr">
                      <option>Mr</option>
                      <option>Mrs</option>
                      <option>Ms</option>
                      <option>Miss</option>
                      <option>Mstr</option>
                    </select>
                  </label>
                  <label className="travel-field">
                    First name
                    <input name={`passengers[${index}][fname]`} className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Last name
                    <input name={`passengers[${index}][lname]`} className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Mobile
                    <input name={`passengers[${index}][mobile]`} className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Email
                    <input name={`passengers[${index}][email]`} type="email" className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Date of birth
                    <input name={`passengers[${index}][dob]`} type="date" className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Gender
                    <select name={`passengers[${index}][gender]`} className="auth-form__input" defaultValue="M">
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                    </select>
                  </label>
                  <label className="travel-field">
                    Address
                    <input name={`passengers[${index}][address]`} className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    City
                    <input name={`passengers[${index}][city]`} className="auth-form__input" required />
                  </label>
                  <label className="travel-field">
                    Country
                    <input
                      name={`passengers[${index}][country]`}
                      className="auth-form__input"
                      defaultValue="India"
                      required
                    />
                  </label>
                  <label className="travel-field">
                    Country code
                    <input
                      name={`passengers[${index}][countryCode]`}
                      className="auth-form__input"
                      defaultValue="IN"
                      maxLength={2}
                      required
                    />
                  </label>
                  {quote.passportRequired ? (
                    <>
                      <label className="travel-field">
                        Passport number
                        <input name={`passengers[${index}][passportNumber]`} className="auth-form__input" required />
                      </label>
                      <label className="travel-field">
                        Passport expiry
                        <input
                          name={`passengers[${index}][passportExpiry]`}
                          type="date"
                          className="auth-form__input"
                          required
                        />
                      </label>
                    </>
                  ) : null}
                </fieldset>
              ))}
              <button type="submit" className="dash-btn dash-btn--primary" disabled={processing}>
                {processing ? 'Ticketing...' : 'Debit wallet and ticket'}
              </button>
            </>
          )}
        </Form>
      ) : null}

      <p className="travel-note">
        <Link href="/flights">Search again</Link>
      </p>
      </div>
      </AdminListPage>
    </>
  )
}
