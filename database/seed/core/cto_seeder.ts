import { BaseSeeder } from '@adonisjs/lucid/seeders'
import app from '@adonisjs/core/services/app'
import Role from '#models/role'
import User from '#models/user'
import { CTO_SLUG } from '#constants/system/system_roles'
import { SEED_CTO_EMAIL, SEED_CTO_PASSWORD } from '#database/seed/core/seed_identity'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { AccountStatus } from '#values/account_status'

const SEED_CTO_FULL_NAME = 'Yash Majethia - CTO'
const SEED_CTO_PHONE = '7698896646'

async function hashSeedPassword(plain: string) {
  const hashManager = await app.container.make('hash')
  return hashManager.make(plain)
}

export async function seedLocalCtoUser() {
  const ctoRole = await Role.query()
    .where('is_system', true)
    .where('is_hidden', true)
    .where('slug', CTO_SLUG)
    .firstOrFail()

  let user = await User.findBy('email', SEED_CTO_EMAIL)
  if (!user) {
    user = new User()
    user.merge({
      fullName: SEED_CTO_FULL_NAME,
      email: SEED_CTO_EMAIL,
      unverifiedEmail: null,
      phone: SEED_CTO_PHONE,
      parentId: null,
      accountStatus: AccountStatus.active,
      emailVerified: true,
      phoneVerified: true,
      mustChangePassword: false,
    })
    user.password = await hashSeedPassword(SEED_CTO_PASSWORD)
    await user.saveQuietly()
  }

  await user.related('roles').sync([ctoRole.id])
  await WalletLedgerService.getOrCreate(user.id)
  return user
}

export default class CtoSeeder extends BaseSeeder {
  async run() {
    await seedLocalCtoUser()
  }
}
