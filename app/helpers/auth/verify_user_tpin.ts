import hash from '@adonisjs/core/services/hash'
import type User from '#models/user'
import WalletError from '#exceptions/wallet_error'

export async function assertUserTpin(user: User, tpin: string) {
  if (!user.tpin) {
    throw new WalletError('Set a Transaction PIN before moving wallet balance.', 'TPIN_REQUIRED')
  }

  if (!(await hash.verify(user.tpin, tpin))) {
    throw new WalletError('Incorrect Transaction PIN.', 'INVALID_TPIN')
  }
}
