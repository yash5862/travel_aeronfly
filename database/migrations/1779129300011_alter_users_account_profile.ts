import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('state').nullable()
      table.string('city').nullable()
      table.string('pincode', 6).nullable()
      table.text('address').nullable()
      table.string('unverified_email', 254).nullable().index()
      table.boolean('must_change_password').notNullable().defaultTo(false)
      table.boolean('email_verified').notNullable().defaultTo(false)
      table.boolean('phone_verified').notNullable().defaultTo(false)
      table.string('profile_picture').nullable()
      table.text('tpin').nullable()
      table.timestamp('tpin_changed_at', { precision: 6, useTz: true }).nullable()
      table
        .integer('parent_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.text('totp_pending_secret').nullable()
      table.text('totp_secret').nullable()
      table.timestamp('totp_enabled_at', { precision: 6, useTz: true }).nullable()
      table.bigInteger('totp_last_consumed_timestep').nullable()
      table.text('recovery_codes').nullable()
      table.timestamp('onboarding_two_factor_skipped_at', { useTz: true }).nullable()
      table.timestamp('onboarding_two_factor_completed_at', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('state')
      table.dropColumn('city')
      table.dropColumn('pincode')
      table.dropColumn('address')
      table.dropColumn('unverified_email')
      table.dropColumn('must_change_password')
      table.dropColumn('email_verified')
      table.dropColumn('phone_verified')
      table.dropColumn('profile_picture')
      table.dropColumn('tpin')
      table.dropColumn('tpin_changed_at')
      table.dropColumn('parent_id')
      table.dropColumn('totp_pending_secret')
      table.dropColumn('totp_secret')
      table.dropColumn('totp_enabled_at')
      table.dropColumn('totp_last_consumed_timestep')
      table.dropColumn('recovery_codes')
      table.dropColumn('onboarding_two_factor_skipped_at')
      table.dropColumn('onboarding_two_factor_completed_at')
    })
  }
}
