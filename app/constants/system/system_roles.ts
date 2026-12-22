export const SUPER_ADMIN_SLUG = 'super_admin' as const

export const CTO_SLUG = 'cto' as const

export const SYSTEM_HIDDEN_ROLE_SLUGS = [SUPER_ADMIN_SLUG, CTO_SLUG] as const

export type SystemHiddenRoleSlug = (typeof SYSTEM_HIDDEN_ROLE_SLUGS)[number]

export function isSystemHiddenRoleSlug(slug: string): slug is SystemHiddenRoleSlug {
  return (SYSTEM_HIDDEN_ROLE_SLUGS as readonly string[]).includes(slug)
}
