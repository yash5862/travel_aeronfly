import Role from '#models/role'
import { INITIAL_ROLES } from '#database/seed/core/initial_roles'
import { permissions, type PermissionKey } from '#start/permissions'

export type SyncSystemRolePermissionResult = {
  roleSlug: string
  permission: string
  status: 'granted' | 'already_had' | 'skipped_role'
}

/**
 * Additive sync: grant any keys from INITIAL_ROLES that the live role is missing.
 * Never removes permissions. Safe for staging after feature deploys.
 *
 * Defaults to system roles (super_admin, cto) which track the full active registry.
 */
export async function syncSystemRolePermissions(options?: {
  dryRun?: boolean
  roleSlugs?: string[]
}): Promise<SyncSystemRolePermissionResult[]> {
  const dryRun = options?.dryRun ?? false
  const roleSlugs = options?.roleSlugs ?? ['super_admin', 'cto']
  const results: SyncSystemRolePermissionResult[] = []

  for (const roleSlug of roleSlugs) {
    const definition = INITIAL_ROLES.find((role) => role.slug === roleSlug)
    const role = await Role.findBy('slug', roleSlug)

    if (!definition || !role) {
      results.push({
        roleSlug,
        permission: '*',
        status: 'skipped_role',
      })
      continue
    }

    const current = new Set(role.permissions ?? [])
    const desired = definition.permissionKeys

    for (const permissionKey of desired) {
      if (current.has(permissionKey)) {
        results.push({
          roleSlug,
          permission: permissionKey,
          status: 'already_had',
        })
        continue
      }

      if (!dryRun) {
        await role.givePermission(permissionKey as PermissionKey)
        current.add(permissionKey)
      }

      results.push({
        roleSlug,
        permission: permissionKey,
        status: 'granted',
      })
    }

    if (roleSlug === 'cto' || roleSlug === 'super_admin') {
      const excluded =
        roleSlug === 'super_admin'
          ? new Set([permissions.getKey('member.delete')])
          : new Set<string>()

      for (const entry of permissions.all()) {
        if (entry.inactive || excluded.has(entry.key) || current.has(entry.key)) {
          continue
        }

        if (!dryRun) {
          await role.givePermission(entry.key as PermissionKey)
          current.add(entry.key)
        }

        results.push({
          roleSlug,
          permission: entry.key,
          status: 'granted',
        })
      }
    }
  }

  return results
}
