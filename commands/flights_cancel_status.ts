import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import FlightCancelService from '#services/flights/flight_cancel_service'

export default class FlightsCancelStatus extends BaseCommand {
  static commandName = 'flights:cancel-status'
  static description = 'Poll vendor cancel status for every cancel-pending flight booking'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const summary = await new FlightCancelService().pollAllCancelPending()
    this.logger.info(
      `Polled ${summary.scanned} cancel-pending booking(s): cancelled=${summary.cancelled} cancel_pending=${summary.cancelPending}`
    )
  }
}
