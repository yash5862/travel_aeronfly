import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import FlightSearch from '#models/flight_search'
import { jsonColumn } from '#models/json_column'

export default class FlightQuote extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare flightSearchId: number

  @column()
  declare userId: number | null

  @column()
  declare clientReferenceId: string

  @column()
  declare traceId: string

  @column()
  declare token: string

  @column()
  declare priceChanged: boolean

  @column()
  declare isLcc: boolean

  @column()
  declare passportRequiredAtBook: boolean

  @column()
  declare passportRequiredAtTicket: boolean

  @column()
  declare quotedPaise: number | null

  @column()
  declare currency: string | null

  @column()
  declare status: string

  @column(jsonColumn)
  declare fareRulesJson: unknown

  @column(jsonColumn)
  declare vendorPayload: unknown

  @column()
  declare errorMessage: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => FlightSearch)
  declare flightSearch: BelongsTo<typeof FlightSearch>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
