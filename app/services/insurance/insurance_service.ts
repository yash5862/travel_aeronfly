import InsuranceSearch from '#models/insurance_search'
import InsuranceBooking from '#models/insurance_booking'
import AeronflyProductClient, { AeronflyConfigError } from '#services/aeronfly/product_client'
import { AERONFLY_INSURANCE_PATHS } from '#constants/aeronfly/product_endpoints'
import { TravelBookingStatus } from '#constants/travel/booking_status'
import { newClientReferenceId } from '#helpers/aeronfly/reference'
import {
  mapInsuranceBook,
  mapInsuranceCancel,
  mapInsuranceSearch,
} from '#services/insurance/insurance_mapper'
import {
  creditCancelRefund,
  debitBeforeBook,
  handleBookFailure,
  markAwaiting,
  refundHardFailure,
  WalletError,
} from '#services/travel/wallet_flow'
import {
  asRecord,
  isPendingCancelStatus,
  isVendorFailed,
  productCancelAccepted,
} from '#services/travel/payload'
import { asPositiveInt } from '#services/buses/bus_mapper'
import { rupeesToPaise } from '#helpers/money/paise'

const client = new AeronflyProductClient('insurance')
const PRODUCT = 'insurance'
const SOURCE = 'insurance_booking'

export default class InsuranceService {
  async search(
    userId: number,
    input: {
      category: string
      coverageRegion: string
      planType: string
      departureDate: string
      passengerCount: number
      passengerAges: number[]
    }
  ) {
    const search = await InsuranceSearch.create({
      userId,
      clientReferenceId: newClientReferenceId('INS'),
      category: input.category,
      coverageRegion: input.coverageRegion,
      planType: input.planType,
      departureDate: input.departureDate,
      passengerCount: input.passengerCount,
      passengerAgesJson: input.passengerAges,
      status: 'pending',
    })

    try {
      const response = await client.post(
        AERONFLY_INSURANCE_PATHS.search,
        {
          client_referenceId: search.clientReferenceId,
          category: input.category,
          coverage_region: input.coverageRegion,
          plan_type: input.planType,
          departure_date: input.departureDate,
          passenger_count: input.passengerCount,
          passenger_ages: input.passengerAges,
        },
        userId
      )
      const mapped = mapInsuranceSearch(response.body)
      search.traceId = mapped.traceId
      search.resultsJson = mapped.results
      search.vendorPayload = response.body
      search.status = mapped.status === 'SUCCESS' && mapped.traceId ? 'completed' : 'failed'
      search.errorMessage =
        search.status === 'completed' ? null : mapped.message || 'Insurance search failed.'
      await search.save()
    } catch (error) {
      search.status = error instanceof AeronflyConfigError ? 'supplier_unconfigured' : 'failed'
      search.errorMessage = error instanceof Error ? error.message : 'Search failed.'
      await search.save()
    }

    return search
  }

  async checkout(
    userId: number,
    search: InsuranceSearch,
    input: {
      token: string
      title: string
      fname: string
      lname: string
      gender: string
      dob: string
      mobile: string
      email: string
      addressLine1: string
      city: string
      countryCode: string
      pincode: string
      destination: string
      passportCountry: string
      beneficiaryTitle: string
      beneficiaryFullName: string
    }
  ) {
    if (!search.traceId) {
      throw new Error('This search has no vendor trace id.')
    }
    const selected = (
      (search.resultsJson as Array<{ token: string; totalPaise: number | null }>) ?? []
    ).find((row) => row.token === input.token)
    if (!selected || selected.totalPaise === null) {
      throw new Error('That insurance fare is not part of this search.')
    }

    const existing = await InsuranceBooking.findBy('insurance_search_id', search.id)
    if (existing) {
      return existing
    }

    const booking = await InsuranceBooking.create({
      userId,
      insuranceSearchId: search.id,
      checkoutReferenceId: newClientReferenceId('IBK'),
      status: TravelBookingStatus.initiated,
      amountPaise: selected.totalPaise,
      traceId: search.traceId,
      token: input.token,
      payloadJson: input,
    })

    try {
      await debitBeforeBook({ product: PRODUCT, booking, userId, paymentSourceType: SOURCE })
    } catch (error) {
      booking.status = TravelBookingStatus.failed
      booking.errorMessage = error instanceof Error ? error.message : 'Wallet debit failed.'
      await booking.save()
      throw error
    }

    try {
      const booked = await client.post(
        AERONFLY_INSURANCE_PATHS.book,
        {
          client_referenceId: booking.checkoutReferenceId,
          trace_id: search.traceId,
          token: input.token,
          passengers: [
            {
              title: input.title,
              fname: input.fname,
              lname: input.lname,
              gender: input.gender,
              dob: input.dob,
              mobile: input.mobile,
              email: input.email,
              address_line_1: input.addressLine1,
              city: input.city,
              country_code: input.countryCode,
              pincode: input.pincode,
              relation_to_insured: 'Self',
              beneficiary_title: input.beneficiaryTitle,
              beneficiary_full_name: input.beneficiaryFullName,
              relation_to_beneficiary: 'sister',
              destination: input.destination,
              passport_country: input.passportCountry,
            },
          ],
        },
        userId
      )
      const mappedBook = mapInsuranceBook(booked.body)
      booking.vendorPayload = booked.body
      if (mappedBook.bookingId) {
        booking.vendorBookingId = mappedBook.bookingId
      }
      await booking.save()
      if (isVendorFailed(mappedBook.status) && !booking.vendorBookingId) {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mappedBook.message || 'Insurance book failed.',
        })
        return booking
      }
      if (mappedBook.status !== 'SUCCESS' || !mappedBook.bookingId) {
        await markAwaiting(
          booking,
          new Error(
            mappedBook.message || 'Insurance book result is unknown. Reconcile before retry.'
          )
        )
        return booking
      }

      const confirmed = await client.post(
        AERONFLY_INSURANCE_PATHS.confirmBooking,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: Number(mappedBook.bookingId),
        },
        userId
      )
      const mappedConfirm = mapInsuranceBook(confirmed.body)
      booking.vendorPayload = confirmed.body
      if (mappedConfirm.bookingId) {
        booking.vendorBookingId = mappedConfirm.bookingId
      }
      await booking.save()
      if (mappedConfirm.status !== 'SUCCESS' || !mappedConfirm.bookingId) {
        await markAwaiting(
          booking,
          new Error(
            mappedConfirm.message || 'Insurance confirm result is unknown. Reconcile before retry.'
          )
        )
        return booking
      }
      booking.status = TravelBookingStatus.confirmed
      booking.errorMessage = null
      await booking.save()
    } catch (error) {
      if (booking.vendorBookingId) {
        await markAwaiting(booking, error)
        return booking
      }
      await handleBookFailure({ product: PRODUCT, booking, paymentSourceType: SOURCE, error })
    }

    return booking
  }

  async reconcile(booking: InsuranceBooking) {
    if (booking.status !== TravelBookingStatus.awaiting) {
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_INSURANCE_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          ...(booking.vendorBookingId ? { booking_id: Number(booking.vendorBookingId) } : {}),
          ...(booking.traceId ? { trace_id: booking.traceId } : {}),
        },
        booking.userId
      )
      const mapped = mapInsuranceBook(fetched.body)
      booking.vendorPayload = fetched.body
      if (mapped.status === 'SUCCESS' && mapped.bookingId) {
        booking.vendorBookingId = mapped.bookingId
        booking.status = TravelBookingStatus.confirmed
        booking.errorMessage = null
        await booking.save()
        return booking
      }
      if (mapped.status === 'FAILED') {
        await refundHardFailure({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          message: mapped.message || 'Reconcile proved the insurance booking was not confirmed.',
        })
        return booking
      }
      booking.errorMessage = 'Reconcile could not prove the insurance booking. It stays awaiting.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Reconcile could not prove the insurance booking.'
      await booking.save()
    }
    return booking
  }

  async cancel(booking: InsuranceBooking, remarks: string) {
    const bookingId = asPositiveInt(booking.vendorBookingId)
    if (booking.status !== TravelBookingStatus.confirmed || bookingId === null) {
      booking.errorMessage = 'Only confirmed insurance bookings can be cancelled.'
      await booking.save()
      return booking
    }
    try {
      const cancelled = await client.post(
        AERONFLY_INSURANCE_PATHS.cancel,
        {
          client_referenceId: booking.checkoutReferenceId,
          booking_id: bookingId,
          remarks,
        },
        booking.userId
      )
      const mapped = mapInsuranceCancel(cancelled.body)
      booking.cancelPayload = cancelled.body
      if (!productCancelAccepted(mapped)) {
        booking.status = TravelBookingStatus.confirmed
        booking.errorMessage =
          mapped.message || 'Cancel was not accepted. The booking stays confirmed.'
        await booking.save()
        return booking
      }
      booking.cancelRequestId = mapped.requestId
      if (
        mapped.refundPaise !== null &&
        mapped.cancelStatus &&
        !isPendingCancelStatus(mapped.cancelStatus)
      ) {
        await creditCancelRefund({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          confirmedPaise: mapped.refundPaise,
        })
        return booking
      }
      booking.status = TravelBookingStatus.cancelPending
      booking.errorMessage =
        'Cancel was accepted. The wallet debit stays until the vendor confirms a refund amount.'
      await booking.save()
    } catch (error) {
      booking.status = TravelBookingStatus.confirmed
      booking.errorMessage = error instanceof Error ? error.message : 'Cancel result is unknown.'
      await booking.save()
    }
    return booking
  }

  async pollCancel(booking: InsuranceBooking) {
    if (booking.status !== TravelBookingStatus.cancelPending) {
      return booking
    }
    try {
      const fetched = await client.post(
        AERONFLY_INSURANCE_PATHS.bookingDetails,
        {
          client_referenceId: booking.checkoutReferenceId,
          ...(booking.vendorBookingId ? { booking_id: Number(booking.vendorBookingId) } : {}),
        },
        booking.userId
      )
      booking.cancelPayload = fetched.body
      const data = asRecord((fetched.body as { data?: unknown })?.data)
      const refundPaise = rupeesToPaise(data?.total_refunded_amount)
      const status = typeof data?.cancellation_status === 'string' ? data.cancellation_status : null
      if (refundPaise !== null && status && !isPendingCancelStatus(status)) {
        await creditCancelRefund({
          product: PRODUCT,
          booking,
          paymentSourceType: SOURCE,
          confirmedPaise: refundPaise,
        })
        return booking
      }
      booking.errorMessage =
        'Insurance cancel has no published status endpoint. Credit stays closed until a confirmed refund amount is mapped from booking details.'
      await booking.save()
    } catch (error) {
      booking.errorMessage =
        error instanceof Error ? error.message : 'Cancel status is unknown. Debit stays.'
      await booking.save()
    }
    return booking
  }
}

export { WalletError }
