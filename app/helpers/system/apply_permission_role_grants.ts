import Role from '#models/role'
import { INITIAL_ROLES } from '#database/seed/core/initial_roles'
import {
  PERMISSION_ROLE_GRANTS,
  RETAILER_USE_PERMISSION_KEYS,
} from '#database/seed/core/permission_role_grants'
import { permissions, type PermissionKey } from '#start/permissions'

export type ApplyPermissionGrantResult = {
  roleSlug: string
  permission: string
  status: 'granted' | 'already_had' | 'skipped_role' | 'skipped_invalid' | 'skipped_use_key'
  note?: string
}

const KNOWN_ROLE_SLUGS = new Set(INITIAL_ROLES.map((role) => role.slug))
const BLOCKED_USE_KEYS = new Set<string>(RETAILER_USE_PERMISSION_KEYS)

function filterGrants(
  since?: string,
  grants: typeof PERMISSION_ROLE_GRANTS = PERMISSION_ROLE_GRANTS
) {
  if (!since) {
    return grants
  }

  return grants.filter((grant) => grant.note?.includes(since))
}

export async function applyPermissionRoleGrants(options?: {
  dryRun?: boolean
  since?: string
  grants?: typeof PERMISSION_ROLE_GRANTS
}): Promise<ApplyPermissionGrantResult[]> {
  const dryRun = options?.dryRun ?? false
  const grants = filterGrants(options?.since, options?.grants)
  const results: ApplyPermissionGrantResult[] = []

  for (const grant of grants) {
    if (BLOCKED_USE_KEYS.has(grant.permissionKey)) {
      results.push({
        roleSlug: grant.roleSlug,
        permission: grant.permissionKey,
        status: 'skipped_use_key',
        note: grant.note,
      })
      continue
    }

    let permissionKey: string
    try {
      permissionKey = permissions.getKey(
        grant.permissionKey as Parameters<typeof permissions.getKey>[0]
      )
    } catch {
      results.push({
        roleSlug: grant.roleSlug,
        permission: grant.permissionKey,
        status: 'skipped_invalid',
        note: grant.note,
      })
      continue
    }

    if (!KNOWN_ROLE_SLUGS.has(grant.roleSlug)) {
      results.push({
        roleSlug: grant.roleSlug,
        permission: permissionKey,
        status: 'skipped_role',
        note: grant.note,
      })
      continue
    }

    const role = await Role.findBy('slug', grant.roleSlug)
    if (!role) {
      results.push({
        roleSlug: grant.roleSlug,
        permission: permissionKey,
        status: 'skipped_role',
        note: grant.note,
      })
      continue
    }

    const current = new Set(role.permissions ?? [])
    if (current.has(permissionKey)) {
      results.push({
        roleSlug: grant.roleSlug,
        permission: permissionKey,
        status: 'already_had',
        note: grant.note,
      })
      continue
    }

    if (!dryRun) {
      await role.givePermission(permissionKey as PermissionKey)
    }

    results.push({
      roleSlug: grant.roleSlug,
      permission: permissionKey,
      status: 'granted',
      note: grant.note,
    })
  }

  return results
}
