import type Role from '#models/role'
import type User from '#models/user'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { BasePolicy } from '@adonisjs/bouncer'
import type { AuthorizerResponse } from '@adonisjs/bouncer/types'

/** Hierarchy checks for roles; permission keys are enforced on routes via middleware. */
export default class RolePolicy extends BasePolicy {
  #hierarchy = new UserHierarchyService()

  async update(actor: User, role: Role): Promise<AuthorizerResponse> {
    return this.#hierarchy.canManageRole(actor, role, await this.#hierarchy.primaryRoleLevel(actor))
  }
}
