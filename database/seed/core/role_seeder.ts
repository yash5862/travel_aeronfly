import { INITIAL_ROLES } from '#database/seed/core/initial_roles'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Role from '#models/role'

export default class RoleSeeder extends BaseSeeder {
  async run() {
    for (const definition of INITIAL_ROLES) {
      const role = await Role.updateOrCreate(
        { slug: definition.slug },
        {
          name: definition.name,
          slug: definition.slug,
          hierarchyLevel: definition.hierarchyLevel,
          isSystem: definition.isSystem,
          isHidden: definition.isHidden,
          roleType: definition.roleType,
        }
      )

      await role.syncPermissions(definition.permissionKeys)
    }
  }
}
