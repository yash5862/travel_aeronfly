import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import FlightReconcileService from '#services/flights/flight_reconcile_service'

export default class FlightsReconcile extends BaseCommand {
  static commandName = 'flights:reconcile'
  static description = 'Fetch vendor booking status for every awaiting flight booking'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const summary = await new FlightReconcileService().reconcileAllAwaiting()
    this.logger.info(
      `Reconciled ${summary.scanned} awaiting booking(s): ticketed=${summary.ticketed} failed=${summary.failed} awaiting=${summary.awaiting}`
    )
  }
}
