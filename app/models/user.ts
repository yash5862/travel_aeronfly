import hash from '@adonisjs/core/services/hash'
import encryption from '@adonisjs/core/services/encryption'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { withTotpManagement } from '@adonisplus/persona/totp'
import { withRoles, withPermissions } from '@adonisplus/permissions'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import Role from '#models/role'
import { withDeniedPermissions } from '#mixins/with_denied_permissions'
import { BOOLEAN_COLUMN } from '#helpers/db/boolean_column'
import {
  AccountStatus,
  isLoginBlockedStatus,
  type AccountStatusValue,
} from '#values/account_status'
import env from '#start/env'

const totpIssuer = env.get('APP_DISPLAY_NAME') ?? 'Latrix Travel'

export default class User extends compose(
  BaseModel,
  withAuthFinder(() => hash.use(), { uids: ['email', 'phone'] }),
  withTotpManagement(encryption, hash, {
    issuer: totpIssuer,
    recoveryCodesCount: 8,
  }),
  withPermissions(),
  withRoles({
    roleModel: () => Role,
    pivotTable: 'user_roles',
  }),
  withDeniedPermissions()
) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare fullName: string | null

  @column()
  declare email: string

  @column()
  declare unverifiedEmail: string | null

  @column()
  declare phone: string | null

  @column({ serializeAs: null })
  declare password: string

  @column(BOOLEAN_COLUMN)
  declare mustChangePassword: boolean

  @column(BOOLEAN_COLUMN)
  declare emailVerified: boolean

  @column(BOOLEAN_COLUMN)
  declare phoneVerified: boolean

  @column()
  declare profilePicture: string | null

  @column()
  declare state: string | null

  @column()
  declare city: string | null

  @column()
  declare pincode: string | null

  @column()
  declare address: string | null

  @column({ serializeAs: null })
  declare tpin: string | null

  @column.dateTime()
  declare tpinChangedAt: DateTime | null

  @column()
  declare parentId: number | null

  @column()
  declare accountStatus: AccountStatusValue

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'parentId' })
  declare parent: BelongsTo<typeof User>

  @hasMany(() => User, { foreignKey: 'parentId' })
  declare children: HasMany<typeof User>

  get initials() {
    const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }

  get isLocked(): boolean {
    return this.accountStatus === AccountStatus.locked
  }

  get isDeactivated(): boolean {
    return this.accountStatus === AccountStatus.deactivated
  }

  get isLoginBlocked(): boolean {
    return isLoginBlockedStatus(this.accountStatus)
  }
}
