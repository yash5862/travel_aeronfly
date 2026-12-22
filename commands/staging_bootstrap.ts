import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import env from '#start/env'
import Role from '#models/role'
import User from '#models/user'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountStatus } from '#values/account_status'
import { INITIAL_ROLES } from '#database/seed/core/initial_roles'

export default class StagingBootstrap extends BaseCommand {
  static commandName = 'staging:bootstrap'
  static description = 'Create roles and one admin on an empty staging database'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const existingUsers = await User.query().count('* as total')
    const total = Number(existingUsers[0]?.$extras.total ?? 0)
    if (total > 0) {
      this.logger.error('staging:bootstrap refuses to run because users already exist')
      this.exitCode = 1
      return
    }

    const email = env.get('STAGING_BOOTSTRAP_EMAIL')?.trim() ?? ''
    const password = env.get('STAGING_BOOTSTRAP_PASSWORD')?.release().trim() ?? ''
    if (!email || !password) {
      this.logger.error('Set STAGING_BOOTSTRAP_EMAIL and STAGING_BOOTSTRAP_PASSWORD first')
      this.exitCode = 1
      return
    }

    for (const definition of INITIAL_ROLES) {
      const role = await Role.updateOrCreate(
        { slug: definition.slug },
        {
          name: definition.name,
          slug: definition.slug,
          hierarchyLevel: definition.hierarchyLevel,
          isSystem: definition.isSystem,
          isHidden: definition.isHidden,
          roleType: definition.roleType,
        }
      )
      await role.syncPermissions(definition.permissionKeys)
    }

    const adminRole = await Role.findByOrFail('slug', 'admin')
    const admin = await User.create({
      email,
      fullName: 'Travel Staging Admin',
      password,
      accountStatus: AccountStatus.active,
      emailVerified: true,
      mustChangePassword: true,
    })
    await admin.related('roles').sync([adminRole.id])
    await WalletLedgerService.getOrCreate(admin.id)

    this.logger.success(`Staging admin is ready for ${admin.email}`)
  }
}
