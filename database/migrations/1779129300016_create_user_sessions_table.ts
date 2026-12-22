import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'user_sessions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table.string('ipv4', 15).nullable()
      table.string('ipv6', 45).nullable()
      table.text('user_agent').nullable()
      table.string('browser_name', 80).nullable()
      table.string('browser_version', 40).nullable()
      table.string('os_name', 80).nullable()
      table.string('os_version', 40).nullable()
      table.string('device_type', 20).nullable()
      table.string('device_label', 120).nullable()
      table.decimal('latitude', 10, 7).nullable()
      table.decimal('longitude', 10, 7).nullable()
      table.decimal('location_accuracy_m', 8, 2).nullable()
      table.string('location_label', 200).nullable()
      table.timestamp('location_updated_at', { precision: 6, useTz: true }).nullable()
      table.timestamp('last_active_at', { precision: 6, useTz: true }).notNullable()
      table.timestamp('revoked_at', { precision: 6, useTz: true }).nullable()
      table.timestamp('created_at', { precision: 6, useTz: true }).notNullable()
      table.timestamp('updated_at', { precision: 6, useTz: true }).nullable()

      table.index(['user_id', 'revoked_at'])
      table.index(['last_active_at'])
      table.index(['revoked_at'])
      table.index(['location_updated_at'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
