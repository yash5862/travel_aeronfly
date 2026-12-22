import { useState } from 'react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import BookingProductTabs from '~/components/travel/BookingProductTabs'
import SearchSuggestField from '~/components/travel/SearchSuggestField'
import TravellerPicker from '~/components/travel/TravellerPicker'
import { loadHotelSuggestions } from '~/lib/travel_suggest'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Supplier = { configured: boolean; hostError: string | null; serviceUnavailable?: string | null }
type Location = { id: string; type: string; name: string; code: string }
type Defaults = { checkinDate: string; checkoutDate: string }

export default function HotelSearch({
  supplier,
  locations,
  query,
  defaults,
}: {
  supplier: Supplier
  locations: Location[]
  query?: string
  defaults: Defaults
}) {
  const { flash, errors } = usePage<{
    flash?: { error?: string }
    errors?: Record<string, string>
  }>().props
  const [locationType, setLocationType] = useState('city')
  const [locationId, setLocationId] = useState('')
  const [locationQuery, setLocationQuery] = useState(query ?? '')

  return (
    <>
      <Head title="Search hotels" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Search hotels' }]}
        title="Search hotels"
        info={
          <p className="travel-page-subtitle">
            Type a city or hotel. Suggestions come from the vendor location lookup.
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
            <Form action="/hotels/search" method="post" className="booking-widget">
              {({ processing }: { processing: boolean }) => (
                <>
                  <input type="hidden" name="locationType" value={locationType} />
                  <input type="hidden" name="locationId" value={locationId} />
                  <input type="hidden" name="locationQuery" value={locationQuery} />
                  <div className="booking-widget__row booking-widget__row--hotel">
                    <div>
                      <SearchSuggestField
                        label="Destination"
                        placeholder="City or hotel"
                        required
                        disabled={!supplier.configured}
                        minChars={2}
                        emptyText="No locations found"
                        initialLabel={query}
                        loadSuggestions={loadHotelSuggestions}
                        onSelect={(suggestion) => {
                          setLocationId(suggestion?.value ?? '')
                          setLocationType(suggestion?.meta?.type || 'city')
                          setLocationQuery(suggestion?.title ?? '')
                        }}
                      />
                      {errors?.locationId ? (
                        <span className="auth-form__error">{errors.locationId}</span>
                      ) : null}
                    </div>
                    <label className="booking-date">
                      <span className="booking-suggest__label">Check-in</span>
                      <input
                        name="checkinDate"
                        type="date"
                        className="booking-suggest__input"
                        defaultValue={defaults.checkinDate}
                        required
                      />
                    </label>
                    <label className="booking-date">
                      <span className="booking-suggest__label">Check-out</span>
                      <input
                        name="checkoutDate"
                        type="date"
                        className="booking-suggest__input"
                        defaultValue={defaults.checkoutDate}
                        required
                      />
                    </label>
                    <TravellerPicker showInfants={false} showCabin={false} />
                  </div>
                  <label className="booking-date booking-nationality">
                    <span className="booking-suggest__label">Nationality</span>
                    <input
                      name="nationality"
                      className="booking-suggest__input"
                      defaultValue="IN"
                      maxLength={2}
                      required
                    />
                  </label>
                  <div className="booking-widget__actions">
                    <button
                      type="submit"
                      className="dash-btn dash-btn--primary"
                      disabled={processing || !supplier.configured || !locationId}
                    >
                      {processing ? 'Searching...' : 'Search hotels'}
                    </button>
                  </div>
                </>
              )}
            </Form>
            {locations.length > 0 ? (
              <ul className="travel-plain-list">
                {locations.map((location) => (
                  <li key={`${location.type}-${location.id}`}>
                    {location.name} · {location.type} · id {location.id}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </AdminListPage>
    </>
  )
}
