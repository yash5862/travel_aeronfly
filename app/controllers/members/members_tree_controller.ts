import type { HttpContext } from '@adonisjs/core/http'
import Role from '#models/role'
import User from '#models/user'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { applyMemberListSearch } from '#helpers/members/member_list_search'
import {
  countAllChildren,
  countNetworkVisibleChildren,
} from '#helpers/members/network_visible_members'
import { serializeMemberRow } from '#helpers/members/serialize_member'
import {
  MEMBERS_PAGE_SIZE,
  TREE_SCOPE_AUTOCOMPLETE_LIMIT,
} from '#constants/members/members_pagination'

export default class MembersTreeController {
  private hierarchy = new UserHierarchyService()

  private async childCountByIdFor(users: User[], includeDeactivated = false) {
    const countChildren = includeDeactivated ? countAllChildren : countNetworkVisibleChildren
    const entries = await Promise.all(
      users.map(async (user) => [user.id, await countChildren(user.id)] as const)
    )
    return Object.fromEntries(entries)
  }

  async treeScope({ auth, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const roleSlug = String(request.input('role', '')).trim()
    const parentIdRaw = request.input('parentId')
    const searchQuery = String(request.input('q', '')).trim()
    const limit = Math.min(
      TREE_SCOPE_AUTOCOMPLETE_LIMIT,
      Math.max(
        1,
        Number(request.input('limit', TREE_SCOPE_AUTOCOMPLETE_LIMIT)) ||
          TREE_SCOPE_AUTOCOMPLETE_LIMIT
      )
    )

    if (
      roleSlug !== 'super_distributor' &&
      roleSlug !== 'master_distributor' &&
      roleSlug !== 'distributor'
    ) {
      return response.badRequest({ message: 'Invalid role filter' })
    }

    if (
      (roleSlug === 'master_distributor' || roleSlug === 'distributor') &&
      (parentIdRaw === undefined || parentIdRaw === '')
    ) {
      return response.badRequest({ message: 'parentId is required for this role filter' })
    }

    const parentId =
      parentIdRaw !== undefined && parentIdRaw !== '' ? Number(parentIdRaw) : undefined
    if (parentId !== undefined && Number.isNaN(parentId)) {
      return response.badRequest({ message: 'Invalid parentId' })
    }

    const targetRole = await Role.query()
      .where('slug', roleSlug)
      .where('is_hidden', false)
      .where('is_system', false)
      .first()
    if (!targetRole) {
      return response.json([])
    }

    if (parentId !== undefined && !(await this.hierarchy.canAccessMember(actor, parentId))) {
      return response.forbidden({ message: 'Access denied' })
    }

    const isSuperAdmin = await this.hierarchy.isSuperAdmin(actor)
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    let query = this.hierarchy.treeScopeMembersQuery(actor, roleSlug, parentId, {
      isSuperAdmin,
      actorLevel,
      targetRoleLevel: targetRole.hierarchyLevel,
    })
    query = applyMemberListSearch(query, searchQuery)
    const users = await query.limit(limit)
    const childCountById = await this.childCountByIdFor(users)
    return response.json(
      users.map((user) => serializeMemberRow(user, { childCount: childCountById[user.id] ?? 0 }))
    )
  }

  async children({ auth, params, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const parentId = Number(params.id)
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const searchQuery = String(request.input('q', '')).trim()

    if (!(await this.hierarchy.canAccessMember(actor, parentId))) {
      return response.forbidden({ message: 'Access denied' })
    }

    let query = User.query()
      .where('parent_id', parentId)
      .whereNot('users.id', actor.id)
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('created_at', 'desc')

    query = this.hierarchy.scopeMemberTreeUsers(query)
    query = applyMemberListSearch(query, searchQuery)

    const paginated = await query.paginate(page, MEMBERS_PAGE_SIZE)
    const childCountById = await this.childCountByIdFor(paginated.all(), true)

    return response.json({
      data: paginated
        .all()
        .map((user) => serializeMemberRow(user, { childCount: childCountById[user.id] ?? 0 })),
      meta: paginated.getMeta(),
    })
  }

  async ancestors({ auth, params, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const targetId = Number(params.id)

    if (!(await this.hierarchy.canAccessMember(actor, targetId))) {
      return response.forbidden({ message: 'Access denied' })
    }

    const actorRole = await this.hierarchy.primaryRole(actor)
    const isSuperAdmin = await this.hierarchy.isSuperAdmin(actor)
    const fullNetwork = this.hierarchy.seesFullNetworkMembers(
      isSuperAdmin,
      actorRole?.slug ?? '',
      actorRole
    )

    const upline: Array<ReturnType<typeof serializeMemberRow>> = []
    let currentId: number | null = targetId
    let includesActor = false

    while (currentId !== null) {
      const user = await User.query()
        .where('id', currentId)
        .preload('roles', (q) => q.where('is_hidden', false))
        .first()
      if (!user) break

      if (await this.hierarchy.appearsInMemberTree(user)) {
        upline.unshift(serializeMemberRow(user, { childCount: await countAllChildren(user.id) }))
      }

      if (user.id === actor.id) {
        includesActor = true
        break
      }

      currentId = user.parentId
    }

    let chain = upline
    if (!includesActor) {
      if (!fullNetwork) {
        return response.forbidden({ message: 'Access denied' })
      }

      if (await this.hierarchy.appearsInMemberTree(actor)) {
        const actorUser = await User.query()
          .where('id', actor.id)
          .preload('roles', (q) => q.where('is_hidden', false))
          .firstOrFail()
        chain = [
          serializeMemberRow(actorUser, { childCount: await countAllChildren(actorUser.id) }),
          ...upline,
        ]
      }
    }

    return response.json(chain)
  }
}
