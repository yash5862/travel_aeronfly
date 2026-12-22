# Cancel and refund

## Charges

- Cancellation charges use `POST /cancellation_charges` with the stored checkout `client_referenceId`, vendor `booking_id`, and `request_type` `full_cancellation`.
- Charges and the quoted refund amount are stored in paise. The quote is not a wallet credit.

## Cancel

- Only a `ticketed` booking can be cancelled.
- Cancel uses `POST /cancel` with the same checkout `client_referenceId`. It does not create a new reference.
- A cancel success message is not a refund. The published example returns `request_status` `Unassigned`.
- After cancel is accepted, the booking becomes `cancel_pending`. The debit stays.

## Status and refund

- Cancellation status uses `POST /cancellation_status` with `request_id` and the same checkout `client_referenceId`.
- The wallet is credited only after the vendor confirms a refund amount. The credit uses channel `travel` and idempotency key `travel-cancel-refund:{checkoutReference}`.
- The credited amount is the confirmed refund in paise. It cannot exceed the original debit.
- `Unassigned`, `Pending`, `Acknowledged`, or a missing refund amount leave the booking `cancel_pending`. The debit stays.
- When a confirmed refund amount is posted, the booking becomes `cancelled`.
- A later `cancellation_status` payload credits only when it includes a numeric `refund_amount` and `request_status` is not `Unassigned`, `Pending`, or `Acknowledged`.
- If cancel times out before the vendor accepts it, the booking stays `ticketed` and the error stays visible. The wallet is not refunded.
- If cancel was already accepted, a timeout on cancel status leaves the booking `cancel_pending`. The debit stays.

## Ops visibility

- `cancel_pending` stays on the bookings list. Staff with `report.flight.view` can see every cancel-pending booking and poll cancel status.
- The booking owner with `service.flight` can quote charges and cancel their own ticketed booking.
- `node ace flights:cancel-status` polls cancel-pending bookings. It refunds only when the vendor confirms the amount.

## Do not

- Treat cancel as a refund.
- Invent a settled cancel status that the vendor has not published.
- Refund the full debit unless the confirmed refund amount equals that debit.
