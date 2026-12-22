import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import { applyPermissionRoleGrants } from '#helpers/system/apply_permission_role_grants'
import { syncSystemRolePermissions } from '#helpers/system/sync_system_role_permissions'

/**
 * Safe post-deploy sync for existing databases.
 *
 * - Runs pending migrations only (never resets / never full seed)
 * - Adds missing permissions to super_admin + cto from the live registry
 * - Applies append-only rows from permission_role_grants.ts
 *
 * Does not re-grant retailer Use keys service.flight, service.hotel, service.bus, service.transfer, or service.insurance.
 * Does not run db:seed, db:reset, or demo seeds.
 */
export default class DeploySync extends BaseCommand {
  static commandName = 'deploy:sync'
  static description =
    'Apply pending migrations and additive permission grants without resetting data'

  static options: CommandOptions = {
    startApp: true,
  }

  @flags.boolean({ description: 'Preview grants without writing; still shows the migration plan' })
  declare dryRun: boolean

  @flags.string({
    description: 'Only apply permission_role_grants whose note contains this value',
  })
  declare since: string

  @flags.boolean({
    description: 'Skip migration:run (permissions only)',
  })
  declare skipMigrations: boolean

  @flags.boolean({
    description: 'Skip system-role permission sync (super_admin / cto)',
  })
  declare skipSystemRoles: boolean

  @flags.boolean({
    description: 'Skip permission_role_grants.ts application',
  })
  declare skipGrants: boolean

  async run() {
    if (!this.skipMigrations) {
      if (this.dryRun) {
        this.logger.info('[dry-run] Would run: node ace migration:run --force')
        await this.kernel.exec('migration:status', [])
      } else {
        this.logger.info('Running pending migrations…')
        const migration = await this.kernel.exec('migration:run', ['--force'])
        if (migration.exitCode !== 0) {
          this.logger.error('migration:run failed')
          this.exitCode = migration.exitCode ?? 1
          return
        }
        this.logger.success('Migrations up to date')
      }
    }

    if (!this.skipSystemRoles) {
      this.logger.info('Syncing missing permissions onto super_admin + cto…')
      const systemResults = await syncSystemRolePermissions({ dryRun: this.dryRun })
      const granted = systemResults.filter((row) => row.status === 'granted')
      const prefix = this.dryRun ? '[dry-run] Would grant' : 'Granted'
      this.logger.info(`${prefix} ${granted.length} system-role permission(s)`)

      if (granted.length > 0 && granted.length <= 40) {
        for (const row of granted) {
          this.logger.info(`  ${row.roleSlug} ← ${row.permission}`)
        }
      }
    }

    if (!this.skipGrants) {
      this.logger.info('Applying permission_role_grants.ts…')
      const grantResults = await applyPermissionRoleGrants({
        dryRun: this.dryRun,
        since: this.since,
      })

      if (grantResults.length === 0) {
        this.logger.info('No matching rows in permission_role_grants.ts')
      } else {
        const granted = grantResults.filter((row) => row.status === 'granted').length
        const skippedUse = grantResults.filter((row) => row.status === 'skipped_use_key').length
        const prefix = this.dryRun ? '[dry-run] Would grant' : 'Granted'
        this.logger.info(`${prefix} ${granted} manifest permission(s)`)
        if (skippedUse > 0) {
          this.logger.info(`Skipped ${skippedUse} retailer Use key grant(s)`)
        }
      }
    }

    this.logger.success(
      this.dryRun
        ? 'Dry-run complete — no database writes for permissions'
        : 'Deploy sync complete (migrations and additive grants)'
    )
  }
}
