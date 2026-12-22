export const EMPLOYEE_TIER_SLUGS = [
  'operation_supervisor',
  'finance_manager',
  'kyc_manager',
] as const

export type EmployeeTierSlug = (typeof EMPLOYEE_TIER_SLUGS)[number]

export const EMPLOYEE_TIER_BY_PATH: Record<
  string,
  { slug: EmployeeTierSlug; label: string; pathSegment: string }
> = {
  'operation-supervisors': {
    slug: 'operation_supervisor',
    label: 'Operation Supervisor',
    pathSegment: 'operation-supervisors',
  },
  'finance-managers': {
    slug: 'finance_manager',
    label: 'Finance Manager',
    pathSegment: 'finance-managers',
  },
  'kyc-managers': {
    slug: 'kyc_manager',
    label: 'KYC Manager',
    pathSegment: 'kyc-managers',
  },
}

export function employeeTierFromPathSegment(segment: string) {
  return EMPLOYEE_TIER_BY_PATH[segment] ?? null
}

export function employeeTierPathForSlug(slug: EmployeeTierSlug) {
  return Object.values(EMPLOYEE_TIER_BY_PATH).find((tier) => tier.slug === slug)!
}

export function isEmployeeTierSlug(value: string): value is EmployeeTierSlug {
  return (EMPLOYEE_TIER_SLUGS as readonly string[]).includes(value)
}

export const EMPLOYEE_TIER_PATH_PATTERN = /^(operation-supervisors|finance-managers|kyc-managers)$/

export const employeeTierPathRouteMatcher = {
  match: EMPLOYEE_TIER_PATH_PATTERN,
  cast: (value: string) => value,
} as const
