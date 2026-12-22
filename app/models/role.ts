import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { withPermissions } from '@adonisplus/permissions'
import { DateTime } from 'luxon'
import type { RoleType } from '#constants/members/role_types'

export default class Role extends compose(BaseModel, withPermissions()) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare slug: string

  @column()
  declare hierarchyLevel: number

  @column()
  declare isSystem: boolean

  @column()
  declare isHidden: boolean

  @column()
  declare roleType: RoleType

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  get isProtected(): boolean {
    return this.isSystem || this.isHidden
  }
}
