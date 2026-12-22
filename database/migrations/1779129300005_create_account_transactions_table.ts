import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'account_transactions'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('from_user_id')
        .unsigned()
        .nullable()
        .references('users.id')
        .onDelete('SET NULL')
      table
        .integer('to_user_id')
        .unsigned()
        .notNullable()
        .references('users.id')
        .onDelete('CASCADE')
      table.bigInteger('amount').notNullable()
      table.string('type', 20).notNullable()
      table.string('description', 255).notNullable()
      table.string('reference_id', 32).notNullable().unique()
      table.string('idempotency_key', 128).nullable().unique()
      table.string('payment_source_type', 32).nullable()
      table.integer('payment_source_id').unsigned().nullable()
      table.string('channel', 16).notNullable()
      table
        .integer('performed_by_user_id')
        .unsigned()
        .nullable()
        .references('users.id')
        .onDelete('SET NULL')
      table.bigInteger('from_user_opening_balance').nullable()
      table.bigInteger('from_user_closing_balance').nullable()
      table.bigInteger('to_user_opening_balance').notNullable()
      table.bigInteger('to_user_closing_balance').notNullable()
      table.timestamp('created_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
