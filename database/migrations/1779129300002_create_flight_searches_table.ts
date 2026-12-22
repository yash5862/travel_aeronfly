import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'flight_searches'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.string('client_reference_id', 64).notNullable().unique()
      table.string('trace_id', 64).nullable()
      table.string('journey_type', 16).notNullable()
      table.string('origin', 3).notNullable()
      table.string('destination', 3).notNullable()
      table.string('departure_date', 10).notNullable()
      table.string('return_date', 10).nullable()
      table.integer('adults').notNullable()
      table.integer('children').notNullable()
      table.integer('infants').notNullable()
      table.string('cabin_class', 32).notNullable()
      table.string('status', 32).notNullable()
      table.text('results_json').nullable()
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
