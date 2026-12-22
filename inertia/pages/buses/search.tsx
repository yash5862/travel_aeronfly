import { useState } from 'react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import BookingProductTabs from '~/components/travel/BookingProductTabs'
import SearchSuggestField from '~/components/travel/SearchSuggestField'
import { commitBusCityId, loadBusCitySuggestions } from '~/lib/travel_suggest'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, usePage, Form } from '@inertiajs/react'

type Supplier = { configured: boolean; hostError: string | null; serviceUnavailable?: string | null }
type Defaults = { departureDate: string }
type Place = { value: string; label: string }

export default function BusSearch({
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
      <Head title="Search buses" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Search buses' }]}
        title="Search buses"
        info={
          <p className="travel-page-subtitle">
            City List is unpublished. Type a vendor city id, or pick an id from your own recent bus
            searches.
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
            <Form action="/buses/search" method="post" className="booking-widget">
              {({ processing }: { processing: boolean }) => (
                <>
                  <div className="booking-widget__row booking-widget__row--bus">
                    <div>
                      <SearchSuggestField
                        key={`origin-${swapTick}`}
                        name="originId"
                        label="From"
                        placeholder="Vendor city id"
                        required
                        disabled={!supplier.configured}
                        minChars={1}
                        emptyText="Type a vendor city id"
                        initialValue={origin.value}
                        initialLabel={origin.label}
                        autoCommit={commitBusCityId}
                        loadSuggestions={loadBusCitySuggestions}
                        onSelect={(suggestion) =>
                          setOrigin({
                            value: suggestion?.value ?? '',
                            label: suggestion
                              ? `${suggestion.title}${suggestion.badge ? ` (${suggestion.badge})` : ''}`
                              : '',
                          })
                        }
                      />
                      {errors?.originId ? (
                        <span className="auth-form__error">{errors.originId}</span>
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
                        name="destinationId"
                        label="To"
                        placeholder="Vendor city id"
                        required
                        disabled={!supplier.configured}
                        minChars={1}
                        emptyText="Type a vendor city id"
                        initialValue={destination.value}
                        initialLabel={destination.label}
                        autoCommit={commitBusCityId}
                        loadSuggestions={loadBusCitySuggestions}
                        onSelect={(suggestion) =>
                          setDestination({
                            value: suggestion?.value ?? '',
                            label: suggestion
                              ? `${suggestion.title}${suggestion.badge ? ` (${suggestion.badge})` : ''}`
                              : '',
                          })
                        }
                      />
                      {errors?.destinationId ? (
                        <span className="auth-form__error">{errors.destinationId}</span>
                      ) : null}
                    </div>
                    <label className="booking-date">
                      <span className="booking-suggest__label">Departure</span>
                      <input
                        name="departureDate"
                        type="date"
                        className="booking-suggest__input"
                        defaultValue={defaults.departureDate}
                        required
                      />
                    </label>
                  </div>
                  <div className="booking-widget__actions">
                    <button
                      type="submit"
                      className="dash-btn dash-btn--primary"
                      disabled={processing || !supplier.configured}
                    >
                      {processing ? 'Searching...' : 'Search buses'}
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
