import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Role from '#models/role'
import User from '#models/user'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountTransactionChannel } from '#constants/wallet/channels'
import { AccountStatus } from '#values/account_status'
import {
  SEED_ADMIN_PASSWORD,
  SEED_RETAILER_EMAIL,
  SEED_RETAILER_PASSWORD,
  SEED_ROOT_ADMIN_EMAIL,
  SEED_SUPER_ADMIN_EMAIL,
  SEED_SUPER_ADMIN_PASSWORD,
} from '#database/seed/core/seed_identity'

export default class MainSeeder extends BaseSeeder {
  async run() {
    const { default: RoleSeeder } = await import('#database/seed/core/role_seeder')
    await new RoleSeeder(this.client).run()

    const { default: CtoSeeder } = await import('#database/seed/core/cto_seeder')
    await new CtoSeeder(this.client).run()

    await this.upsertUser({
      email: SEED_SUPER_ADMIN_EMAIL,
      password: SEED_SUPER_ADMIN_PASSWORD,
      fullName: 'Latrix Root',
      roleSlug: 'super_admin',
    })
    const admin = await this.upsertUser({
      email: SEED_ROOT_ADMIN_EMAIL,
      password: SEED_ADMIN_PASSWORD,
      fullName: 'Latrix Admin',
      phone: '8200872703',
      roleSlug: 'admin',
    })
    const retailer = await this.upsertUser({
      email: SEED_RETAILER_EMAIL,
      password: SEED_RETAILER_PASSWORD,
      fullName: 'Travel Retailer',
      phone: '9876543210',
      roleSlug: 'retailer',
      parentId: admin.id,
    })

    await WalletLedgerService.getOrCreate(retailer.id)
    await WalletLedgerService.credit({
      toUserId: retailer.id,
      amount: 5_000_000,
      description: 'Local seed opening balance',
      idempotencyKey: 'seed-retailer-opening',
      channel: AccountTransactionChannel.admin,
    })
  }

  private async upsertUser(input: {
    email: string
    password: string
    fullName: string
    phone?: string
    roleSlug: string
    parentId?: number
  }) {
    const role = await Role.findByOrFail('slug', input.roleSlug)
    const existing = await User.findBy('email', input.email)
    const user = existing
      ? await existing
          .merge({
            fullName: input.fullName,
            phone: input.phone ?? null,
            accountStatus: AccountStatus.active,
            parentId: input.parentId ?? existing.parentId,
            emailVerified: true,
            phoneVerified: Boolean(input.phone),
          })
          .save()
      : await User.create({
          email: input.email,
          fullName: input.fullName,
          phone: input.phone ?? null,
          password: input.password,
          accountStatus: AccountStatus.active,
          parentId: input.parentId ?? null,
          emailVerified: true,
          phoneVerified: Boolean(input.phone),
          mustChangePassword: false,
        })
    await user.related('roles').sync([role.id])
    await WalletLedgerService.getOrCreate(user.id)
    return user
  }
}
