export const MEMBER_TIER_SLUGS = [
  'super_distributor',
  'master_distributor',
  'distributor',
  'retailer',
] as const

export type MemberTierSlug = (typeof MEMBER_TIER_SLUGS)[number]

export const MEMBER_TIER_BY_PATH: Record<
  string,
  { slug: MemberTierSlug; label: string; pathSegment: string }
> = {
  'super-distributors': {
    slug: 'super_distributor',
    label: 'Super Distributor',
    pathSegment: 'super-distributors',
  },
  'master-distributors': {
    slug: 'master_distributor',
    label: 'Master Distributor',
    pathSegment: 'master-distributors',
  },
  'distributors': {
    slug: 'distributor',
    label: 'Distributor',
    pathSegment: 'distributors',
  },
  'retailers': {
    slug: 'retailer',
    label: 'Retailer',
    pathSegment: 'retailers',
  },
}

export function memberTierFromPathSegment(segment: string) {
  return MEMBER_TIER_BY_PATH[segment] ?? null
}

export function memberTierPathForSlug(slug: MemberTierSlug): string {
  const entry = Object.values(MEMBER_TIER_BY_PATH).find((tier) => tier.slug === slug)
  return entry ? `/members/${entry.pathSegment}` : '/members'
}

export function isMemberTierSlug(value: string): value is MemberTierSlug {
  return (MEMBER_TIER_SLUGS as readonly string[]).includes(value)
}

export const MEMBER_TIER_PATH_PATTERN =
  /^(super-distributors|master-distributors|distributors|retailers)$/

export const memberTierPathRouteMatcher = {
  match: MEMBER_TIER_PATH_PATTERN,
  cast: (value: string) => value,
} as const
