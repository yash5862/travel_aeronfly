export const searchSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Flight Search Successful',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  origin: 'DEL',
  destination: 'BOM',
  result: [
    {
      flight_unique_id: 'ba6ff5410c69fa26d377f15751ad3b01',
      source: 'Indigo',
      airlinecode: '6E',
      segments: [
        {
          flight_number: '5175',
          airline_code: '6E',
          airline_name: 'IndiGo',
          origin: { airport_code: 'DEL', departure_time: '2026-12-13 12:55:00' },
          destination: { airport_code: 'BOM', arrival_time: '2026-12-13 14:55:00' },
          duration: '2h 0m',
        },
      ],
      fare_options: [
        {
          token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW',
          is_lcc: true,
          fare_option: 'Corporate Fare',
          refundable: true,
          fare: { currency: 'INR', total_amount: 7116 },
        },
      ],
    },
  ],
}

export const fareRuleSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Fare Rules Retrieved Successfully',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: [{ origin: 'DEL', destination: 'BOM', fare_rules: '<b>Non refundable</b>' }],
}

export const fareQuoteSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Fare Quote Successful',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  price_changed: true,
  result: [
    {
      token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW',
      is_lcc: true,
      passport_required_at_book: false,
      passport_required_at_ticket: false,
      fare: { currency: 'INR', total_amount: 7852 },
    },
  ],
}

export const ticketSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Flight Booking successful.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    pnr: '859A5U',
    booking_id: 1995801,
    price_changed: false,
    is_lcc: true,
    ticket_status: 'OK',
  },
}

export const ticketHardFail = {
  status: 'FAILED',
  status_code: '400',
  message: 'Ticket failed.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    price_changed: false,
  },
}

export const ticketSuccessWithoutPnr = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Flight Booking successful.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    booking_id: 1995801,
    price_changed: false,
    is_lcc: true,
    ticket_status: 'OK',
  },
}

export const fareQuoteNonLcc = {
  ...fareQuoteSuccess,
  result: [
    {
      token: 'flt_LJP3K6Tr16lddOWrk8b70rY8vMH98Bm3sTOR4KZW',
      is_lcc: false,
      passport_required_at_book: false,
      passport_required_at_ticket: false,
      fare: { currency: 'INR', total_amount: 7852 },
    },
  ],
}

export const bookSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Flight Booked Successfully',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    pnr: '859A5U',
    booking_id: 1995801,
    price_changed: false,
    is_lcc: false,
  },
}

export const ticketPriceChanged = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Fare changed.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    pnr: '859A5U',
    booking_id: 1995801,
    price_changed: true,
    is_lcc: true,
    ticket_status: 'OK',
  },
}

export const fetchBookingsSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Booking fetched successfully.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    pnr: '859A5U',
    booking_id: 1995801,
    passengers: [{ ticket: '1234567890123' }],
  },
}

export const fetchBookingsFailed = {
  status: 'FAILED',
  status_code: '400',
  message: 'Ticket was not issued.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {},
}

export const fetchBookingsSuccessWithoutPnr = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Booking fetched without a ticket.',
  trace_id: '1684adf8-2e11-466c-9a28-4c8271357dd9',
  result: {
    booking_id: 1995801,
    passengers: [],
  },
}

export const cancellationChargesSuccess = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Cancellation charges fetched.',
  cancellation_charges: 1500,
  refund_amount: 6352,
}

export const cancelUnassigned = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Cancellation requested.',
  request_id: 'CXL1995801',
  request_status: 'Unassigned',
}

export const cancellationStatusUnassigned = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Cancellation status fetched.',
  request_status: 'Unassigned',
}

export const cancellationStatusWithoutRefund = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Cancellation status fetched.',
  request_status: 'Completed',
}

export const cancellationStatusConfirmed = {
  status: 'SUCCESS',
  status_code: '200',
  message: 'Cancellation status fetched.',
  request_status: 'Completed',
  refund_amount: 9000,
}
