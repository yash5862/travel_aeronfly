export const hotelLocations = {
  status: 'SUCCESS',
  data: [{ id: '221688', type: 'city', name: 'Mumbai', code: 'BOM' }],
}

export const hotelSearchSuccess = {
  status: 'SUCCESS',
  message: 'ok',
  trace_id: 'hotel-trace-1',
  search_status: 'completed',
  search_details: [
    {
      hotel_code: 'HTL1',
      hotel_name: 'Harbour Inn',
      address: 'Marine Drive',
      star_rating: 4,
      rate: { total_amount: 2500 },
    },
  ],
}

export const hotelRoomsSuccess = {
  status: 'SUCCESS',
  room_details: [
    {
      hotel_code: 'HTL1',
      hotel_name: 'Harbour Inn',
      rooms: [{ reservation_code: 'RESVCODE1', room_name: 'Deluxe', total_fare: 2500 }],
    },
  ],
}

export const hotelPreBookSuccess = {
  status: 'SUCCESS',
  pre_book_details: [
    {
      rooms: [{ reservation_code: 'RESVCODE1', net_amount: 2500 }],
    },
  ],
  booking_validation: { packaged_fare: false, packaged_details_required: false },
}

export const hotelBookSuccess = {
  status: 'SUCCESS',
  booking_details: { booking_id: '9001', confirm_booking: true, price_changed: false },
}

export const hotelBookHardFail = {
  status: 'FAILED',
  message: 'Hotel book failed.',
  booking_details: { booking_id: null, confirm_booking: false },
}

export const hotelBookSuccessWithoutBookingId = {
  status: 'SUCCESS',
  booking_details: { confirm_booking: true, price_changed: false },
}

export const hotelCancelFailed = {
  status: 'FAILED',
  message: 'Hotel cancel failed.',
  cancellation_details: { cancel_id: null, cancel_status: 'FAILED' },
}

export const hotelCancelAcknowledged = {
  status: 'SUCCESS',
  cancellation_details: {
    cancel_id: '11',
    cancel_status: 'Acknowledged',
    refunded_amount: 2500,
  },
}

export const hotelCancelUnassigned = {
  status: 'SUCCESS',
  cancellation_details: {
    cancel_id: '11',
    cancel_status: 'Unassigned',
    refunded_amount: 2500,
  },
}

export const hotelCancelPending = {
  status: 'SUCCESS',
  cancellation_details: {
    cancel_id: '11',
    cancel_status: 'Pending',
    refunded_amount: 2500,
  },
}

export const hotelBookingDetailsConfirmedRefund = {
  status: 'SUCCESS',
  booking_details: {
    booking_id: '9001',
    confirm_booking: true,
    cancellation_details: {
      cancel_id: '11',
      cancel_status: 'Confirmed',
      refunded_amount: 2000,
    },
  },
}

export const busSearchSuccess = {
  status: 'SUCCESS',
  data: {
    trace_id: 'bus-trace-1',
    search_result: [
      {
        token: 'bus-token-1',
        travel_name: 'Cityline',
        bus_type: 'AC Seater',
        departure_time: '21:00',
        arrival_time: '06:00',
        fare: { total_amount: 800 },
      },
    ],
  },
}

export const busSeatLayoutSuccess = {
  status: 'SUCCESS',
  data: {
    seat_layout: [{ seat_no: '12', seat_status: 'available', fare: { total_amount: 800 } }],
  },
}

export const busBoardingSuccess = {
  status: 'SUCCESS',
  data: {
    boarding_point_details: [{ boarding_point_id: '101', boarding_point_name: 'Dadar' }],
    dropping_point_details: [{ dropping_point_id: '202', dropping_point_name: 'Swargate' }],
  },
}

export const busBlockSuccess = { status: 'SUCCESS', data: { blocked: true } }

export const busBookSuccess = {
  status: 'SUCCESS',
  data: { booking_id: '7001', pnr: 'BUSPNR1', booking_status: 'confirmed' },
}

export const busBookHardFail = {
  status: 'FAILED',
  message: 'Bus book failed.',
  data: {},
}

export const busBookSuccessWithoutBookingId = {
  status: 'SUCCESS',
  data: { pnr: 'BUSPNR1', booking_status: 'confirmed' },
}

export const busCancelFailed = {
  status: 'FAILED',
  message: 'Bus cancel failed.',
  data: {},
}

export const busCancelAcknowledged = {
  status: 'SUCCESS',
  data: {
    cancellation_details: [
      { request_id: '21', request_status: 'Acknowledged', refunded_amount: 800 },
    ],
  },
}

export const busCancelUnassigned = {
  status: 'SUCCESS',
  data: {
    cancellation_details: [
      { request_id: '21', request_status: 'Unassigned', refunded_amount: 800 },
    ],
  },
}

export const busCancelPending = {
  status: 'SUCCESS',
  data: {
    cancellation_details: [{ request_id: '21', request_status: 'Pending', refunded_amount: 800 }],
  },
}

export const busCancelConfirmed = {
  status: 'SUCCESS',
  data: {
    cancellation_details: [{ request_id: '21', request_status: 'Confirmed', refunded_amount: 600 }],
  },
}

export const transferSearchSuccess = {
  status: 'SUCCESS',
  data: {
    trace_id: 'trf-trace-1',
    search_results: [
      {
        token: '31',
        vehicles: [{ vehicle_id: '41', vehicle_type: 'Sedan', fare: { total_amount: 1200 } }],
      },
    ],
  },
}

export const transferBookSuccess = {
  status: 'SUCCESS',
  data: { booking_id: '8001', booking_confirmed: false },
}

export const transferConfirmSuccess = {
  status: 'SUCCESS',
  data: { booking_id: '8001', booking_confirmed: true },
}

export const transferConfirmIncomplete = {
  status: 'SUCCESS',
  data: { booking_id: '8001', booking_confirmed: false },
}

export const transferCancelFailed = {
  status: 'FAILED',
  message: 'Transfer cancel failed.',
  data: {},
}

export const transferBookHardFail = {
  status: 'FAILED',
  message: 'Transfer book failed.',
  data: {},
}

export const transferCancelPending = {
  status: 'SUCCESS',
  data: { request_id: '31', cancel_status: 'Pending', refunded_amount: 1200 },
}

export const transferCancelAcknowledged = {
  status: 'SUCCESS',
  data: { request_id: '31', cancel_status: 'Acknowledged', refunded_amount: 1200 },
}

export const transferCancelUnassigned = {
  status: 'SUCCESS',
  data: { request_id: '31', cancel_status: 'Unassigned', refunded_amount: 1200 },
}

export const transferCancelConfirmed = {
  status: 'SUCCESS',
  data: { request_id: '31', cancel_status: 'Confirmed', refunded_amount: 900 },
}

export const insuranceSearchSuccess = {
  status: 'SUCCESS',
  data: {
    trace_id: 'ins-trace-1',
    result: [{ token: '51', fare: { total_amount: 450 } }],
  },
}

export const insuranceBookSuccess = {
  status: 'SUCCESS',
  data: { booking_id: '6001' },
}

export const insuranceConfirmSuccess = {
  status: 'SUCCESS',
  data: { booking_id: '6001' },
}

export const insuranceConfirmIncomplete = {
  status: 'SUCCESS',
  data: {},
}

export const insuranceCancelFailed = {
  status: 'FAILED',
  message: 'Insurance cancel failed.',
  data: {},
}

export const insuranceBookHardFail = {
  status: 'FAILED',
  message: 'Insurance book failed.',
  data: {},
}

export const insuranceCancelAcknowledged = {
  status: 'SUCCESS',
  data: {
    total_refunded_amount: 450,
    cancellation_details: [
      { request_id: '41', cancellation_status: 'Acknowledged', refunded_amount: 450 },
    ],
  },
}

export const insuranceCancelUnassigned = {
  status: 'SUCCESS',
  data: {
    total_refunded_amount: 450,
    cancellation_details: [
      { request_id: '41', cancellation_status: 'Unassigned', refunded_amount: 450 },
    ],
  },
}

export const insuranceCancelPending = {
  status: 'SUCCESS',
  data: {
    total_refunded_amount: 450,
    cancellation_details: [
      { request_id: '41', cancellation_status: 'Pending', refunded_amount: 450 },
    ],
  },
}

export const insuranceBookingDetailsConfirmedRefund = {
  status: 'SUCCESS',
  data: {
    booking_id: '6001',
    cancellation_status: 'Confirmed',
    total_refunded_amount: 300,
  },
}
