import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import FlightQuote from '#models/flight_quote'
import FlightSearch from '#models/flight_search'
import { jsonColumn } from '#models/json_column'

export default class FlightBooking extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare flightQuoteId: number

  @column()
  declare flightSearchId: number

  @column()
  declare checkoutReferenceId: string

  @column()
  declare status: string

  @column()
  declare isLcc: boolean

  @column()
  declare amountPaise: number

  @column()
  declare pnr: string | null

  @column()
  declare vendorBookingId: string | null

  @column()
  declare debitTransactionId: number | null

  @column()
  declare refundTransactionId: number | null

  @column()
  declare cancelRequestId: string | null

  @column()
  declare cancellationChargesPaise: number | null

  @column()
  declare quotedRefundPaise: number | null

  @column()
  declare confirmedRefundPaise: number | null

  @column(jsonColumn)
  declare passengersJson: unknown

  @column(jsonColumn)
  declare vendorPayload: unknown

  @column(jsonColumn)
  declare cancelPayload: unknown

  @column()
  declare errorMessage: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => FlightQuote)
  declare flightQuote: BelongsTo<typeof FlightQuote>

  @belongsTo(() => FlightSearch)
  declare flightSearch: BelongsTo<typeof FlightSearch>
}
