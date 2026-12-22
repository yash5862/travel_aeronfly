import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import env from '#start/env'
import { seedLocalCtoUser } from '#database/seed/core/cto_seeder'

export default class SeedCto extends BaseCommand {
  static commandName = 'seed:cto'
  static description = 'Create the local CTO login on an existing development database'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    if (env.get('NODE_ENV') === 'production') {
      this.logger.error('seed:cto is local-only and refuses production')
      this.exitCode = 1
      return
    }

    try {
      const user = await seedLocalCtoUser()
      this.logger.success(`Local CTO login is ready for user ${user.email}`)
    } catch (error) {
      this.logger.error(
        error instanceof Error
          ? error.message
          : 'CTO seed failed because the hidden CTO role is missing'
      )
      this.exitCode = 1
    }
  }
}
