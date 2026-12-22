import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'
import { jsonColumn } from '#models/json_column'

export default class AeronflyApiLog extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number | null

  @column()
  declare product: string | null

  @column()
  declare endpoint: string

  @column()
  declare clientReferenceId: string | null

  @column()
  declare traceId: string | null

  @column()
  declare httpStatus: number | null

  @column()
  declare durationMs: number | null

  @column()
  declare outcome: string

  @column(jsonColumn)
  declare requestPayload: unknown

  @column(jsonColumn)
  declare responsePayload: unknown

  @column()
  declare errorMessage: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
