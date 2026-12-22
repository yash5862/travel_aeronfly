# Booking details and reconcile

## Details

- Booking show requires `service.flight` or `report.flight.view`.
- A retailer sees only their own booking. Staff with `report.flight.view` can open every booking.
- The page shows checkout reference, status, PNR, vendor booking id, route, date, amount in rupees, passengers, debit and refund ledger ids, and the last error.
- Awaiting stays visible. A debit without a proven ticket is never marked settled.

## Reconcile

- Reconcile is the heal path for `awaiting` bookings. It uses `POST /fetch_bookings`.
- The call sends the stored vendor `booking_id` and the same checkout `client_referenceId`. It does not create a new checkout reference.
- If the booking has no vendor `booking_id`, reconcile cannot prove the ticket. The booking stays awaiting and the debit stays.
- Ticket issued requires vendor `SUCCESS` and a PNR. Then the booking becomes `ticketed` and the debit stays.
- If the vendor returns `FAILED`, the ticket was not issued. The booking becomes `failed` and the original debit is refunded with `travel-refund:{checkoutReference}`.
- `SUCCESS` without a PNR is not proof that the ticket failed. The booking stays `awaiting` and the debit stays.
- Timeout, HTTP error, missing credentials, or an unclear payload leave the booking `awaiting`. The debit stays.
- Reconcile does not retry book or ticket.

## Who can reconcile

- The booking owner with `service.flight` can reconcile their awaiting booking.
- Staff with `report.flight.view` can reconcile any awaiting booking.
- `node ace flights:reconcile` runs the same heal path for every awaiting booking.

## Do not

- Refund on timeout.
- Retry book or ticket with a new checkout reference.
- Treat a missing `booking_id` as a failed ticket.
