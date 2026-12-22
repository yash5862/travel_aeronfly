import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'aeronfly_api_logs'

  async up() {
    const hasProduct = await this.schema.hasColumn(this.tableName, 'product')
    this.schema.alterTable(this.tableName, (table) => {
      if (!hasProduct) {
        table.string('product', 32).nullable()
      }
    })
    this.schema.alterTable(this.tableName, (table) => {
      table.string('trace_id', 255).nullable().alter()
    })
  }

  async down() {
    const hasProduct = await this.schema.hasColumn(this.tableName, 'product')
    if (hasProduct) {
      this.schema.alterTable(this.tableName, (table) => {
        table.dropColumn('product')
      })
    }
  }
}
