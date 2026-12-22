export const ROLE_TYPES = ['member', 'employee', 'staff'] as const

export type RoleType = (typeof ROLE_TYPES)[number]

export function isRoleType(value: string): value is RoleType {
  return (ROLE_TYPES as readonly string[]).includes(value)
}
