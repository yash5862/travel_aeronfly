import FlightBooking from '#models/flight_booking'
import type FlightQuote from '#models/flight_quote'
import AeronflyClient, {
  AeronflyCallError,
  AeronflyConfigError,
} from '#services/aeronfly/aeronfly_client'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import WalletError from '#exceptions/wallet_error'
import { FlightBookingStatus } from '#constants/flights/booking_status'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { WalletTransactionType } from '#constants/wallet/transaction_types'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import { mapTicketResult } from '#services/flights/search_mapper'
import type { Infer } from '@vinejs/vine/types'
import type { flightCheckoutValidator } from '#validators/flights/checkout'

type CheckoutInput = Infer<typeof flightCheckoutValidator>
type PassengerInput = CheckoutInput['passengers'][number]

const client = new AeronflyClient()

function vendorPassengers(passengers: PassengerInput[]) {
  return passengers.map((passenger) => ({
    title: passenger.title,
    fname: passenger.fname,
    lname: passenger.lname,
    mobile: passenger.mobile,
    email: passenger.email,
    passenger_type: passenger.passengerType,
    dob: passenger.dob,
    gender: passenger.gender,
    address: passenger.address,
    city: passenger.city,
    country: passenger.country,
    country_code: passenger.countryCode,
    ...(passenger.passportNumber
      ? {
          passport_number: passenger.passportNumber,
          passport_expiry: passenger.passportExpiry ?? null,
        }
      : {}),
  }))
}

function assertPassengerCounts(
  passengers: PassengerInput[],
  search: { adults: number; children: number; infants: number }
) {
  const counts = { adult: 0, child: 0, infant: 0 }
  for (const passenger of passengers) {
    counts[passenger.passengerType] += 1
  }
  if (
    counts.adult !== search.adults ||
    counts.child !== search.children ||
    counts.infant !== search.infants
  ) {
    throw new Error('Passenger counts must match the search.')
  }
}

function assertPassport(quote: FlightQuote, passengers: PassengerInput[]) {
  if (!quote.passportRequiredAtBook && !quote.passportRequiredAtTicket) {
    return
  }
  for (const passenger of passengers) {
    if (!passenger.passportNumber || !passenger.passportExpiry) {
      throw new Error('Passport number and expiry are required for this fare.')
    }
  }
}

export default class FlightCheckoutService {
  async checkout(userId: number, quote: FlightQuote, input: CheckoutInput) {
    if (quote.status !== 'quoted' || quote.quotedPaise === null) {
      throw new Error('This fare is not ready for checkout.')
    }

    const search = quote.flightSearch
    assertPassengerCounts(input.passengers, search)
    assertPassport(quote, input.passengers)

    const existing = await FlightBooking.findBy('flight_quote_id', quote.id)
    if (existing) {
      return existing
    }

    const booking = await FlightBooking.create({
      userId,
      flightQuoteId: quote.id,
      flightSearchId: quote.flightSearchId,
      checkoutReferenceId: newClientReferenceId('TKT'),
      status: FlightBookingStatus.initiated,
      isLcc: quote.isLcc,
      amountPaise: quote.quotedPaise,
      passengersJson: input.passengers,
    })

    try {
      const debit = await WalletLedgerService.debit({
        userId,
        amount: quote.quotedPaise,
        description: `Flight checkout ${booking.checkoutReferenceId}`,
        performedByUserId: userId,
        idempotencyKey: `travel-debit:${booking.checkoutReferenceId}`,
        paymentSourceType: 'flight_booking',
        paymentSourceId: booking.id,
        channel: AccountTransactionChannel.travel,
      })
      booking.debitTransactionId = debit.id
      await booking.save()
    } catch (error) {
      booking.status = FlightBookingStatus.failed
      booking.errorMessage = error instanceof Error ? error.message : 'Wallet debit failed.'
      await booking.save()
      throw error
    }

    try {
      await this.issueTicket(userId, quote, booking, input.passengers)
    } catch (error) {
      await this.handleVendorFailure(booking, error)
    }

    return booking
  }

  private async issueTicket(
    userId: number,
    quote: FlightQuote,
    booking: FlightBooking,
    passengers: PassengerInput[]
  ) {
    const mappedPassengers = vendorPassengers(passengers)
    let pnr: string | null = null
    let bookingId: string | null = null

    if (!booking.isLcc) {
      const booked = await client.book(
        {
          trace_id: quote.traceId,
          token: quote.token,
          client_referenceId: booking.checkoutReferenceId,
          passengers: mappedPassengers,
        },
        userId
      )
      const mappedBook = mapTicketResult(booked.body)
      booking.vendorPayload = booked.body
      if (mappedBook.pnr) {
        booking.pnr = mappedBook.pnr
      }
      if (mappedBook.bookingId) {
        booking.vendorBookingId = mappedBook.bookingId
      }
      await booking.save()
      if (mappedBook.priceChanged) {
        throw new Error('The supplier changed this fare after debit.')
      }
      if (mappedBook.status === 'FAILED') {
        throw new Error(mappedBook.message || 'Book failed.')
      }
      if (mappedBook.status !== 'SUCCESS' || !mappedBook.pnr || !mappedBook.bookingId) {
        booking.status = FlightBookingStatus.awaiting
        booking.errorMessage =
          mappedBook.message || 'Book result is unknown. Reconcile before retry.'
        await booking.save()
        return
      }
      pnr = mappedBook.pnr
      bookingId = mappedBook.bookingId
    }

    const ticketBody = booking.isLcc
      ? {
          trace_id: quote.traceId,
          token: quote.token,
          client_referenceId: booking.checkoutReferenceId,
          passengers: mappedPassengers,
        }
      : {
          trace_id: quote.traceId,
          token: quote.token,
          client_referenceId: booking.checkoutReferenceId,
          pnr,
          booking_id: bookingId ? Number(bookingId) : null,
        }

    const ticketed = await client.ticket(ticketBody, userId)
    const mappedTicket = mapTicketResult(ticketed.body)
    booking.vendorPayload = ticketed.body
    if (mappedTicket.pnr) {
      booking.pnr = mappedTicket.pnr
    }
    if (mappedTicket.bookingId) {
      booking.vendorBookingId = mappedTicket.bookingId
    }
    await booking.save()
    if (mappedTicket.priceChanged) {
      throw new Error('The supplier changed this fare after debit.')
    }
    if (mappedTicket.status === 'FAILED') {
      throw new Error(mappedTicket.message || 'Ticket was not issued.')
    }
    if (mappedTicket.status !== 'SUCCESS' || !mappedTicket.pnr || !booking.vendorBookingId) {
      booking.status = FlightBookingStatus.awaiting
      booking.errorMessage =
        mappedTicket.message || 'Ticket result is unknown. Reconcile before retry.'
      await booking.save()
      return
    }

    booking.pnr = mappedTicket.pnr
    booking.status = FlightBookingStatus.ticketed
    booking.errorMessage = null
    await booking.save()
  }

  private async handleVendorFailure(booking: FlightBooking, error: unknown) {
    const unknown =
      error instanceof AeronflyCallError &&
      (error.outcome === 'timeout' || error.outcome === 'error' || error.outcome === 'http_error')
    const config = error instanceof AeronflyConfigError

    if (unknown || config) {
      booking.status = FlightBookingStatus.awaiting
      booking.errorMessage =
        error instanceof Error ? error.message : 'Ticket result is unknown. Reconcile before retry.'
      await booking.save()
      return
    }

    if (booking.debitTransactionId && booking.userId) {
      try {
        const refund = await WalletLedgerService.credit({
          toUserId: booking.userId,
          amount: booking.amountPaise,
          description: `Flight refund ${booking.checkoutReferenceId}`,
          performedByUserId: booking.userId,
          idempotencyKey: `travel-refund:${booking.checkoutReferenceId}`,
          paymentSourceType: 'flight_booking',
          paymentSourceId: booking.id,
          channel: AccountTransactionChannel.travel,
          type: WalletTransactionType.refund,
        })
        booking.refundTransactionId = refund.id
      } catch (refundError) {
        booking.status = FlightBookingStatus.awaiting
        booking.errorMessage =
          refundError instanceof Error
            ? refundError.message
            : 'The refund could not be posted. The booking stays awaiting.'
        await booking.save()
        return
      }
    }

    booking.status = FlightBookingStatus.failed
    booking.errorMessage = error instanceof Error ? error.message : 'Ticket failed.'
    await booking.save()
  }
}

export { WalletError }
