import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import WalletError from '#exceptions/wallet_error'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { AeronflyCallError, AeronflyConfigError } from '#services/aeronfly/aeronfly_client'
import { cappedRefundPaise } from '#services/travel/payload'
import { coerceWalletPaise } from '#helpers/wallet/paise'

export type TravelBookingRow = {
  id: number
  userId: number | null
  checkoutReferenceId: string
  status: string
  amountPaise: number
  debitTransactionId: number | null
  refundTransactionId: number | null
  errorMessage: string | null
  save: () => Promise<unknown>
}

export function isUnknownVendorError(error: unknown) {
  return (
    error instanceof AeronflyCallError &&
    (error.outcome === 'timeout' || error.outcome === 'error' || error.outcome === 'http_error')
  )
}

export async function debitBeforeBook(input: {
  product: string
  booking: TravelBookingRow
  userId: number
  paymentSourceType: string
}) {
  const debit = await WalletLedgerService.debit({
    userId: input.userId,
    amount: input.booking.amountPaise,
    description: `${input.product} checkout ${input.booking.checkoutReferenceId}`,
    performedByUserId: input.userId,
    idempotencyKey: `${input.product}-debit:${input.booking.checkoutReferenceId}`,
    paymentSourceType: input.paymentSourceType,
    paymentSourceId: input.booking.id,
    channel: AccountTransactionChannel.travel,
  })
  input.booking.debitTransactionId = debit.id
  await input.booking.save()
  return debit
}

export async function refundHardFailure(input: {
  product: string
  booking: TravelBookingRow
  paymentSourceType: string
  message: string
}) {
  if (input.booking.debitTransactionId && input.booking.userId) {
    try {
      const refund = await WalletLedgerService.credit({
        toUserId: input.booking.userId,
        amount: input.booking.amountPaise,
        description: `${input.product} refund ${input.booking.checkoutReferenceId}`,
        performedByUserId: input.booking.userId,
        idempotencyKey: `${input.product}-refund:${input.booking.checkoutReferenceId}`,
        paymentSourceType: input.paymentSourceType,
        paymentSourceId: input.booking.id,
        channel: AccountTransactionChannel.travel,
        type: WalletTransactionType.refund,
      })
      input.booking.refundTransactionId = refund.id
    } catch (error) {
      input.booking.status = TravelBookingStatus.awaiting
      input.booking.errorMessage =
        error instanceof Error
          ? error.message
          : 'The refund could not be posted. The booking stays awaiting.'
      await input.booking.save()
      return
    }
  }

  input.booking.status = TravelBookingStatus.failed
  input.booking.errorMessage = input.message
  await input.booking.save()
}

export async function markAwaiting(booking: TravelBookingRow, error: unknown) {
  booking.status = TravelBookingStatus.awaiting
  booking.errorMessage =
    error instanceof Error ? error.message : 'Booking result is unknown. Reconcile before retry.'
  await booking.save()
}

export async function handleBookFailure(input: {
  product: string
  booking: TravelBookingRow
  paymentSourceType: string
  error: unknown
}) {
  const unknown = isUnknownVendorError(input.error) || input.error instanceof AeronflyConfigError
  if (unknown) {
    await markAwaiting(input.booking, input.error)
    return
  }

  await refundHardFailure({
    product: input.product,
    booking: input.booking,
    paymentSourceType: input.paymentSourceType,
    message: input.error instanceof Error ? input.error.message : 'Booking failed.',
  })
}

export async function creditCancelRefund(input: {
  product: string
  booking: TravelBookingRow & { confirmedRefundPaise?: number | null }
  paymentSourceType: string
  confirmedPaise: number
}) {
  const debitPaise = coerceWalletPaise(input.booking.amountPaise)
  const creditPaise = cappedRefundPaise(input.confirmedPaise, debitPaise)
  if ('confirmedRefundPaise' in input.booking) {
    input.booking.confirmedRefundPaise = creditPaise
  }

  if (creditPaise > 0 && input.booking.userId) {
    const refund = await WalletLedgerService.credit({
      toUserId: input.booking.userId,
      amount: creditPaise,
      description: `${input.product} cancel refund ${input.booking.checkoutReferenceId}`,
      performedByUserId: input.booking.userId,
      idempotencyKey: `${input.product}-cancel-refund:${input.booking.checkoutReferenceId}`,
      paymentSourceType: input.paymentSourceType,
      paymentSourceId: input.booking.id,
      channel: AccountTransactionChannel.travel,
      type: WalletTransactionType.refund,
    })
    input.booking.refundTransactionId = refund.id
  }

  input.booking.status = TravelBookingStatus.cancelled
  input.booking.errorMessage = null
  await input.booking.save()
}

export { WalletError }
