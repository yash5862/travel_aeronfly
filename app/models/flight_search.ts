import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import FlightQuote from '#models/flight_quote'
import { jsonColumn } from '#models/json_column'
import type { FlightSearchResult } from '#services/flights/search_mapper'

export default class FlightSearch extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare clientReferenceId: string

  @column()
  declare traceId: string | null

  @column()
  declare journeyType: string

  @column()
  declare origin: string

  @column()
  declare destination: string

  @column()
  declare departureDate: string

  @column()
  declare returnDate: string | null

  @column()
  declare adults: number

  @column()
  declare children: number

  @column()
  declare infants: number

  @column()
  declare cabinClass: string

  @column()
  declare status: string

  @column(jsonColumn)
  declare resultsJson: FlightSearchResult[] | null

  @column(jsonColumn)
  declare vendorPayload: unknown

  @column()
  declare errorMessage: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @hasMany(() => FlightQuote)
  declare quotes: HasMany<typeof FlightQuote>
}
