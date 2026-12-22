import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import { jsonColumn } from '#models/json_column'

export default class TransferSearch extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare clientReferenceId: string

  @column()
  declare traceId: string | null

  @column()
  declare countryCode: string

  @column()
  declare destinationId: string

  @column()
  declare pickupCategory: string

  @column()
  declare pickupCode: string

  @column()
  declare dropoffCategory: string

  @column()
  declare dropoffCode: string

  @column()
  declare pickupDate: string

  @column()
  declare pickupTime: string

  @column()
  declare adults: number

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
