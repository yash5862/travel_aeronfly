import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import User from '#models/user'
import { AccountStatus } from '#values/account_status'

/** Members UI: locked accounts stay visible; deactivated accounts are hidden from the network. */
export function scopeNetworkVisibleMembers(
  query: ModelQueryBuilderContract<typeof User>
): ModelQueryBuilderContract<typeof User> {
  return query.whereNot('account_status', AccountStatus.deactivated)
}

export async function countNetworkVisibleChildren(parentId: number): Promise<number> {
  const rows = await scopeNetworkVisibleMembers(User.query())
    .where('parent_id', parentId)
    .count('* as total')

  return Number(rows[0].$extras.total)
}

/** Tree view includes deactivated members as disabled nodes. */
export async function countAllChildren(parentId: number): Promise<number> {
  const rows = await User.query().where('parent_id', parentId).count('* as total')

  return Number(rows[0].$extras.total)
}
