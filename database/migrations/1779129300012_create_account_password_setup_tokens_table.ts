import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'account_password_setup_tokens'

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
      table.string('purpose', 20).notNullable()
      table.string('hash', 64).notNullable().unique()
      table.timestamp('expires_at', { precision: 6, useTz: true }).notNullable()
      table.timestamp('consumed_at', { precision: 6, useTz: true }).nullable()
      table.timestamp('created_at', { precision: 6, useTz: true }).notNullable()

      table.index(['user_id', 'purpose'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
