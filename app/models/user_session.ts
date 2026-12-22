import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export default class UserSession extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare userId: number

  @column({ columnName: 'ipv4' })
  declare ipv4: string | null

  @column({ columnName: 'ipv6' })
  declare ipv6: string | null

  @column()
  declare userAgent: string | null

  @column()
  declare browserName: string | null

  @column()
  declare browserVersion: string | null

  @column()
  declare osName: string | null

  @column()
  declare osVersion: string | null

  @column()
  declare deviceType: string | null

  @column()
  declare deviceLabel: string | null

  @column()
  declare latitude: number | null

  @column()
  declare longitude: number | null

  @column()
  declare locationAccuracyM: number | null

  @column()
  declare locationLabel: string | null

  @column.dateTime()
  declare locationUpdatedAt: DateTime | null

  @column.dateTime()
  declare lastActiveAt: DateTime

  @column.dateTime()
  declare revokedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  get isActive() {
    return this.revokedAt === null
  }
}
