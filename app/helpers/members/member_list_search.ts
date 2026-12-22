import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import type User from '#models/user'

const PG_INT_MAX = 2_147_483_647

export function parseUserIdSearchTerm(term: string): number | null {
  const trimmed = term.trim()
  if (!/^\d+$/.test(trimmed)) {
    return null
  }

  const id = Number.parseInt(trimmed, 10)
  if (!Number.isSafeInteger(id) || id <= 0 || id > PG_INT_MAX) {
    return null
  }

  return id
}

export function applyMemberListSearch(
  query: ModelQueryBuilderContract<typeof User>,
  search: string
): ModelQueryBuilderContract<typeof User> {
  const terms = search.trim().split(/\s+/).filter(Boolean)
  if (terms.length === 0) {
    return query
  }

  for (const term of terms) {
    const like = `%${term}%`
    const id = parseUserIdSearchTerm(term)
    query.where((builder) => {
      builder.whereILike('full_name', like).orWhereILike('email', like).orWhereILike('phone', like)
      if (id !== null) {
        builder.orWhere('users.id', id)
      }
    })
  }

  return query
}
