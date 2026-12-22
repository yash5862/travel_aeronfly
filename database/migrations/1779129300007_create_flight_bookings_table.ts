import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'flight_bookings'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table
        .integer('flight_quote_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('flight_quotes.id')
        .onDelete('CASCADE')
      table
        .integer('flight_search_id')
        .unsigned()
        .notNullable()
        .references('flight_searches.id')
        .onDelete('CASCADE')
      table.string('checkout_reference_id', 64).notNullable().unique()
      table.string('status', 32).notNullable()
      table.boolean('is_lcc').notNullable().defaultTo(false)
      table.integer('amount_paise').notNullable()
      table.string('pnr', 32).nullable()
      table.string('vendor_booking_id', 32).nullable()
      table.integer('debit_transaction_id').unsigned().nullable()
      table.integer('refund_transaction_id').unsigned().nullable()
      table.text('passengers_json').nullable()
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
