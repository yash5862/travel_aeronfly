import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import InsuranceSearch from '#models/insurance_search'
import { jsonColumn } from '#models/json_column'

export default class InsuranceBooking extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare insuranceSearchId: number | null

  @column()
  declare checkoutReferenceId: string

  @column()
  declare status: string

  @column()
  declare amountPaise: number

  @column()
  declare traceId: string | null

  @column()
  declare token: string | null

  @column()
  declare vendorBookingId: string | null

  @column()
  declare vendorPnr: string | null

  @column()
  declare debitTransactionId: number | null

  @column()
  declare refundTransactionId: number | null

  @column()
  declare cancelRequestId: string | null

  @column()
  declare confirmedRefundPaise: number | null

  @column(jsonColumn)
  declare payloadJson: unknown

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

  @belongsTo(() => InsuranceSearch)
  declare insuranceSearch: BelongsTo<typeof InsuranceSearch>
}
