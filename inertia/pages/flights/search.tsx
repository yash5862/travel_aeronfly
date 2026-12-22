import { useState } from 'react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import BookingProductTabs from '~/components/travel/BookingProductTabs'
import SearchSuggestField from '~/components/travel/SearchSuggestField'
import TravellerPicker from '~/components/travel/TravellerPicker'
import { commitIata, loadAirportSuggestions } from '~/lib/travel_suggest'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Supplier = {
  configured: boolean
  hostError: string | null
  serviceUnavailable?: string | null
}

type Defaults = {
  departureDate: string
  returnDate: string
}

type Place = { value: string; label: string }

export default function FlightSearch({
  supplier,
  defaults,
}: {
  supplier: Supplier
  defaults: Defaults
}) {
  const { flash, errors } = usePage<{
    flash?: { error?: string }
    errors?: Record<string, string>
  }>().props
  const [journeyType, setJourneyType] = useState('oneway')
  const [origin, setOrigin] = useState<Place>({ value: '', label: '' })
  const [destination, setDestination] = useState<Place>({ value: '', label: '' })
  const [swapTick, setSwapTick] = useState(0)

  function swapPlaces() {
    setOrigin(destination)
    setDestination(origin)
    setSwapTick((tick) => tick + 1)
  }

  return (
    <>
      <Head title="Search flights" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Search flights' }]}
        title="Search flights"
        info={
          <p className="travel-page-subtitle">
            Type a city or airport code. Search still submits the 3-letter IATA code.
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

          <div className="booking-search">
            <BookingProductTabs />
            <Form action="/flights/search" method="post" className="booking-widget">
              {({ processing }: { processing: boolean }) => (
                <>
                  <input type="hidden" name="journeyType" value={journeyType} />
                  <div className="booking-trip" role="group" aria-label="Journey type">
                    <button
                      type="button"
                      className={`booking-trip__option${journeyType === 'oneway' ? ' is-active' : ''}`}
                      onClick={() => setJourneyType('oneway')}
                    >
                      One way
                    </button>
                    <button
                      type="button"
                      className={`booking-trip__option${journeyType === 'return' ? ' is-active' : ''}`}
                      onClick={() => setJourneyType('return')}
                    >
                      Return
                    </button>
                  </div>
                  <div className="booking-widget__row booking-widget__row--route">
                    <div>
                      <SearchSuggestField
                        key={`origin-${swapTick}`}
                        name="origin"
                        label="From"
                        placeholder="City or airport"
                        required
                        disabled={!supplier.configured}
                        minChars={1}
                        emptyText="No airports match"
                        initialValue={origin.value}
                        initialLabel={origin.label}
                        autoCommit={commitIata}
                        loadSuggestions={loadAirportSuggestions}
                        onSelect={(suggestion) =>
                          setOrigin({
                            value: suggestion?.value ?? '',
                            label: suggestion
                              ? `${suggestion.title}${suggestion.badge ? ` (${suggestion.badge})` : ''}`
                              : '',
                          })
                        }
                      />
                      {errors?.origin ? (
                        <span className="auth-form__error">{errors.origin}</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="booking-swap"
                      aria-label="Swap origin and destination"
                      onClick={swapPlaces}
                    >
                      ⇄
                    </button>
                    <div>
                      <SearchSuggestField
                        key={`destination-${swapTick}`}
                        name="destination"
                        label="To"
                        placeholder="City or airport"
                        required
                        disabled={!supplier.configured}
                        minChars={1}
                        emptyText="No airports match"
                        initialValue={destination.value}
                        initialLabel={destination.label}
                        autoCommit={commitIata}
                        loadSuggestions={loadAirportSuggestions}
                        onSelect={(suggestion) =>
                          setDestination({
                            value: suggestion?.value ?? '',
                            label: suggestion
                              ? `${suggestion.title}${suggestion.badge ? ` (${suggestion.badge})` : ''}`
                              : '',
                          })
                        }
                      />
                      {errors?.destination ? (
                        <span className="auth-form__error">{errors.destination}</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="booking-widget__row booking-widget__row--meta">
                    <label className="booking-date">
                      <span className="booking-suggest__label">Departure</span>
                      <input
                        name="departureDate"
                        type="date"
                        className="booking-suggest__input"
                        defaultValue={defaults.departureDate}
                        required
                      />
                      {errors?.departureDate ? (
                        <span className="auth-form__error">{errors.departureDate}</span>
                      ) : null}
                    </label>
                    {journeyType === 'return' ? (
                      <label className="booking-date">
                        <span className="booking-suggest__label">Return</span>
                        <input
                          name="returnDate"
                          type="date"
                          className="booking-suggest__input"
                          defaultValue={defaults.returnDate}
                          required
                        />
                        {errors?.returnDate ? (
                          <span className="auth-form__error">{errors.returnDate}</span>
                        ) : null}
                      </label>
                    ) : (
                      <div />
                    )}
                    <TravellerPicker />
                  </div>
                  <div className="booking-widget__actions">
                    <button
                      type="submit"
                      className="dash-btn dash-btn--primary"
                      disabled={processing || !supplier.configured}
                    >
                      {processing ? 'Searching...' : 'Search flights'}
                    </button>
                  </div>
                </>
              )}
            </Form>
          </div>
        </div>
      </AdminListPage>
    </>
  )
}
