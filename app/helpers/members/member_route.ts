/** Numeric member IDs (1, 2, 3, …) used in routes. */
export const MEMBER_ID_ROUTE_PATTERN = /^\d+$/

export const memberIdRouteMatcher = {
  match: MEMBER_ID_ROUTE_PATTERN,
  cast: (value: string) => value,
} as const

export function parseMemberRouteId(value: string | number | undefined | null): number | null {
  if (value === undefined || value === null) {
    return null
  }

  const raw = String(value).trim()
  if (!MEMBER_ID_ROUTE_PATTERN.test(raw)) {
    return null
  }

  const id = Number.parseInt(raw, 10)
  return Number.isFinite(id) && id > 0 ? id : null
}
