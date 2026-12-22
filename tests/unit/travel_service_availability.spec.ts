import { test } from '@japa/runner'
import {
  assertTravelServiceAvailable,
  getTravelServiceState,
  setTravelServiceEnabled,
} from '#helpers/travel/service_availability'
import TravelServiceUnavailableError from '#exceptions/travel_service_unavailable_error'

test.group('Travel service availability', () => {
  test('defaults a missing setting row to On', async ({ assert }) => {
    const state = await getTravelServiceState('flight')
    assert.isTrue(state.enabled)
    assert.isNull(state.disabledReason)
  })

  test('blocks a service that is Off and includes the stored reason', async ({ assert }) => {
    await setTravelServiceEnabled('flight', false, 'Supplier downtime')
    await assert.rejects(
      () => assertTravelServiceAvailable('flight'),
      TravelServiceUnavailableError
    )
    const state = await getTravelServiceState('flight')
    assert.isFalse(state.enabled)
    assert.equal(state.disabledReason, 'Supplier downtime')
  })
})
