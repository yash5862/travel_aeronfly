import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import SystemSetting from '#models/system_setting'
import WalletError from '#exceptions/wallet_error'
import { coerceWalletPaise } from '#helpers/wallet/paise'
import { formatPaise } from '#helpers/money/paise'

export const MINIMUM_ACCOUNT_BALANCE_KEY = 'minimum_account_balance_paise'

export async function getMinimumAccountBalancePaise(
  trx?: TransactionClientContract
): Promise<number> {
  const query = trx ? SystemSetting.query({ client: trx }) : SystemSetting.query()
  const stored = await query.where('key', MINIMUM_ACCOUNT_BALANCE_KEY).first()
  if (!stored) {
    return 0
  }
  const parsed = Number(stored.value)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }
  return coerceWalletPaise(parsed)
}

export function spendableAfterFloorPaise(spendablePaise: number, minimumPaise: number): number {
  return Math.max(0, spendablePaise - Math.max(0, minimumPaise))
}

export function assertSpendableAfterDebit(
  spendablePaise: number,
  amountPaise: number,
  minimumPaise: number
) {
  if (spendablePaise - amountPaise < minimumPaise) {
    throw new WalletError(
      `Spendable balance cannot fall below ${formatPaise(minimumPaise)}.`,
      'BELOW_MINIMUM_BALANCE'
    )
  }
}
