import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'flight_quotes'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('flight_search_id')
        .unsigned()
        .notNullable()
        .references('flight_searches.id')
        .onDelete('CASCADE')
      table.integer('user_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.string('client_reference_id', 64).notNullable().unique()
      table.string('trace_id', 64).notNullable()
      table.string('token', 128).notNullable()
      table.boolean('price_changed').notNullable().defaultTo(false)
      table.integer('quoted_paise').nullable()
      table.string('currency', 8).nullable()
      table.string('status', 32).notNullable()
      table.text('fare_rules_json').nullable()
      table.text('vendor_payload').nullable()
      table.string('error_message', 512).nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
