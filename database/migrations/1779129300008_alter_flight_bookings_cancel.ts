import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'flight_bookings'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('cancel_request_id', 64).nullable()
      table.integer('cancellation_charges_paise').nullable()
      table.integer('quoted_refund_paise').nullable()
      table.integer('confirmed_refund_paise').nullable()
      table.text('cancel_payload').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('cancel_request_id')
      table.dropColumn('cancellation_charges_paise')
      table.dropColumn('quoted_refund_paise')
      table.dropColumn('confirmed_refund_paise')
      table.dropColumn('cancel_payload')
    })
  }
}
