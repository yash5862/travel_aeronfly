import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class AccountTransaction extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare fromUserId: number | null

  @column()
  declare toUserId: number

  @column()
  declare amount: number

  @column()
  declare type: string

  @column()
  declare description: string

  @column()
  declare referenceId: string

  @column()
  declare idempotencyKey: string | null

  @column()
  declare paymentSourceType: string | null

  @column()
  declare paymentSourceId: number | null

  @column()
  declare channel: string

  @column()
  declare performedByUserId: number | null

  @column()
  declare fromUserOpeningBalance: number | null

  @column()
  declare fromUserClosingBalance: number | null

  @column()
  declare toUserOpeningBalance: number

  @column()
  declare toUserClosingBalance: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
