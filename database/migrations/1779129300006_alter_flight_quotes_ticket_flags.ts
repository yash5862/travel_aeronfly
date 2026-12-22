import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'flight_quotes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('is_lcc').notNullable().defaultTo(false)
      table.boolean('passport_required_at_book').notNullable().defaultTo(false)
      table.boolean('passport_required_at_ticket').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('is_lcc')
      table.dropColumn('passport_required_at_book')
      table.dropColumn('passport_required_at_ticket')
    })
  }
}
