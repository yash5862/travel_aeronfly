import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { currentLaunchReadiness } from '#helpers/launch/current_readiness'
import { formatLaunchReadinessReport } from '#helpers/launch/readiness'

export default class LaunchCheck extends BaseCommand {
  static commandName = 'launch:check'
  static description =
    'Report whether production soft launch is ready. Fails closed when credentials, host, or vendor answers are missing.'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const readiness = await currentLaunchReadiness()
    this.logger.log(formatLaunchReadinessReport(readiness))

    if (!readiness.ready) {
      this.exitCode = 1
    }
  }
}
