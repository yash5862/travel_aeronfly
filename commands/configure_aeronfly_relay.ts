import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import env from '#start/env'
import { saveAeronflyRelaySettings } from '#helpers/aeronfly/relay'

export default class ConfigureAeronflyRelay extends BaseCommand {
  static commandName = 'aeronfly:relay'
  static description = 'Save AeronFly relay settings without printing the secret'

  static options: CommandOptions = {
    startApp: true,
  }

  @flags.boolean({ description: 'Enable the relay' })
  declare enable: boolean

  @flags.boolean({ description: 'Disable the relay' })
  declare disable: boolean

  @flags.string({ description: 'Relay host origin. Omit on staging.' })
  declare host: string

  async run() {
    if (this.enable && this.disable) {
      this.logger.error('Use either --enable or --disable')
      this.exitCode = 1
      return
    }

    const secret = env.get('AERONFLY_RELAY_SECRET')?.release().trim() ?? ''
    try {
      const saved = await saveAeronflyRelaySettings({
        enabled: this.disable ? false : this.enable ? true : true,
        host: this.host ?? '',
        secret,
      })
      this.logger.success(
        `Relay ${saved.enabled ? 'on' : 'off'}; mode ${
          saved.clientEnabled ? 'client' : saved.serverEnabled ? 'host' : 'direct'
        }; secret ${saved.secretConfigured ? 'on file' : 'missing'}`
      )
    } catch (error) {
      this.logger.error(
        error instanceof Error ? error.message : 'Relay settings could not be saved'
      )
      this.exitCode = 1
    }
  }
}
