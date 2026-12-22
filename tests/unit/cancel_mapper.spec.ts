import { test } from '@japa/runner'
import {
  cancelAccepted,
  cappedRefundPaise,
  confirmedCancelRefund,
  mapCancelResult,
  mapCancellationCharges,
  mapCancellationStatus,
} from '#services/flights/cancel_mapper'
import {
  cancelUnassigned,
  cancellationChargesSuccess,
  cancellationStatusConfirmed,
  cancellationStatusUnassigned,
  cancellationStatusWithoutRefund,
} from '../fixtures/aeronfly.js'

test.group('Cancel mapper', () => {
  test('stores cancellation charges and quoted refund in paise', ({ assert }) => {
    const mapped = mapCancellationCharges(cancellationChargesSuccess)
    assert.equal(mapped.cancellationChargesPaise, 150_000)
    assert.equal(mapped.quotedRefundPaise, 635_200)
  })

  test('treats Unassigned cancel success as accepted and not a refund', ({ assert }) => {
    const mapped = mapCancelResult(cancelUnassigned)
    assert.equal(mapped.requestId, 'CXL1995801')
    assert.equal(mapped.requestStatus, 'Unassigned')
    assert.isTrue(cancelAccepted(mapped))
    assert.isFalse(
      confirmedCancelRefund({ requestStatus: mapped.requestStatus, refundPaise: null })
    )
  })

  test('does not confirm a refund when status has no refund_amount', ({ assert }) => {
    assert.isFalse(confirmedCancelRefund(mapCancellationStatus(cancellationStatusUnassigned)))
    assert.isFalse(confirmedCancelRefund(mapCancellationStatus(cancellationStatusWithoutRefund)))
  })

  test('reads published nested cancel and charges payloads', ({ assert }) => {
    const charges = mapCancellationCharges({
      status: 'SUCCESS',
      result: { cancellation_charges: 8280, refund_amount: 1162 },
    })
    assert.equal(charges.cancellationChargesPaise, 828_000)
    assert.equal(charges.quotedRefundPaise, 116_200)

    const cancelled = mapCancelResult({
      status: 'SUCCESS',
      result: [{ request_id: 316082, request_status: 'Unassigned', remarks: 'Successful' }],
    })
    assert.equal(cancelled.requestId, '316082')
    assert.equal(cancelled.requestStatus, 'Unassigned')
    assert.isTrue(cancelAccepted(cancelled))

    const status = mapCancellationStatus({
      status: 'SUCCESS',
      result: { request_id: 316082, request_status: 'Unassigned' },
    })
    assert.equal(status.requestStatus, 'Unassigned')
    assert.isNull(status.refundPaise)
  })

  test('confirms a numeric refund_amount when request_status is not pending', ({ assert }) => {
    const mapped = mapCancellationStatus(cancellationStatusConfirmed)
    assert.equal(mapped.refundPaise, 900_000)
    assert.isTrue(confirmedCancelRefund(mapped))
    assert.equal(cappedRefundPaise(mapped.refundPaise ?? 0, 785_200), 785_200)
  })
})
