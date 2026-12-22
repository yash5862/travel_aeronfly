import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'aeronfly_api_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.string('endpoint', 64).notNullable()
      table.string('client_reference_id', 64).nullable()
      table.string('trace_id', 64).nullable()
      table.integer('http_status').nullable()
      table.integer('duration_ms').nullable()
      table.string('outcome', 32).notNullable()
      table.text('request_payload').nullable()
      table.text('response_payload').nullable()
      table.string('error_message', 512).nullable()
      table.timestamp('created_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
