import { router } from '@inertiajs/react'

export type ListNavPayload = Record<string, string | number | boolean | null | undefined>

function cleanListParams(params: ListNavPayload): Record<string, string | number> {
  const query: Record<string, string | number> = {}

  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') {
      continue
    }
    query[key] = value as string | number
  }

  return query
}

/** GET navigation for filter bars, pagination, and report fetches. */
export function navigateListGet(url: string, params: ListNavPayload = {}) {
  router.get(url, cleanListParams(params), {
    preserveState: true,
    preserveScroll: false,
  })
}
