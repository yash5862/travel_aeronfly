import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import { jsonColumn } from '#models/json_column'

export default class HotelSearch extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare clientReferenceId: string

  @column()
  declare traceId: string | null

  @column()
  declare locationQuery: string | null

  @column()
  declare locationType: string | null

  @column()
  declare locationId: string | null

  @column()
  declare checkinDate: string

  @column()
  declare checkoutDate: string

  @column()
  declare nationality: string

  @column()
  declare adults: number

  @column()
  declare children: number

  @column()
  declare status: string

  @column(jsonColumn)
  declare resultsJson: unknown

  @column(jsonColumn)
  declare selectionJson: unknown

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
}
