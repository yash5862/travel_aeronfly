import {
  isMemberTierSlug,
  memberTierPathForSlug,
  MEMBER_TIER_BY_PATH,
} from '#constants/members/member_tiers'
import { employeeTierPathForSlug, isEmployeeTierSlug } from '#constants/members/employee_tiers'
import { STAFF_ADMIN_LIST, STAFF_ADMIN_SLUG } from '#constants/members/staff_tiers'

export function memberListReturnPathForRoleSlug(roleSlug: string | null | undefined) {
  if (!roleSlug) {
    return '/members/tree'
  }

  if (roleSlug === STAFF_ADMIN_SLUG) {
    return `/members/${STAFF_ADMIN_LIST.pathSegment}`
  }

  if (isMemberTierSlug(roleSlug)) {
    return memberTierPathForSlug(roleSlug)
  }

  if (isEmployeeTierSlug(roleSlug)) {
    return `/employees/${employeeTierPathForSlug(roleSlug).pathSegment}`
  }

  return '/members/tree'
}

export function memberListBreadcrumbLabelForRoleSlug(roleSlug: string | null | undefined) {
  if (!roleSlug) {
    return 'Members'
  }

  if (roleSlug === STAFF_ADMIN_SLUG) {
    return STAFF_ADMIN_LIST.label
  }

  if (isMemberTierSlug(roleSlug)) {
    const entry = Object.values(MEMBER_TIER_BY_PATH).find((tier) => tier.slug === roleSlug)
    return entry ? `${entry.label}s` : 'Members'
  }

  if (isEmployeeTierSlug(roleSlug)) {
    return `${employeeTierPathForSlug(roleSlug).label}s`
  }

  return 'Members'
}
