import Role from '#models/role'
import User from '#models/user'
import { permissions } from '#start/permissions'
import { scopeNetworkVisibleMembers } from '#helpers/members/network_visible_members'
import type { MemberTierSlug } from '#constants/members/member_tiers'
import { MEMBER_TIER_SLUGS } from '#constants/members/member_tiers'
import type { EmployeeTierSlug } from '#constants/members/employee_tiers'
import { EMPLOYEE_TIER_SLUGS } from '#constants/members/employee_tiers'
import type { RoleType } from '#constants/members/role_types'
import { STAFF_ADMIN_SLUG } from '#constants/members/staff_tiers'
import { CTO_SLUG, SUPER_ADMIN_SLUG } from '#constants/system/system_roles'
import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'

function isPortalStaffSlug(slug: string) {
  return slug === STAFF_ADMIN_SLUG
}

function preloadMemberListParent(parentQuery: ModelQueryBuilderContract<typeof User>) {
  parentQuery.preload('roles', (q) => q.where('is_hidden', false))
}

/**
 * RBAC uses `roles.hierarchy_level` from the database (lower number = higher privilege).
 * - Assign / create: any non-system role strictly below the actor's level.
 * - Tier lists: admin / super-admin see all users at a role; others see direct children only.
 */
export default class UserHierarchyService {
  #minVisibleLevelCache: number | null = null

  async minVisibleHierarchyLevel(): Promise<number> {
    if (this.#minVisibleLevelCache !== null) {
      return this.#minVisibleLevelCache
    }

    const role = await Role.query()
      .where('is_hidden', false)
      .where('is_system', false)
      .where('role_type', 'staff')
      .orderBy('hierarchy_level', 'asc')
      .first()

    this.#minVisibleLevelCache = role?.hierarchyLevel ?? 99
    return this.#minVisibleLevelCache
  }

  async isTopTierActor(actorLevel: number): Promise<boolean> {
    return actorLevel === (await this.minVisibleHierarchyLevel())
  }

  async isSuperAdmin(user: User): Promise<boolean> {
    const roles = await user.getRoles()
    return roles.some((role) => role.slug === SUPER_ADMIN_SLUG)
  }

  async isCto(user: User): Promise<boolean> {
    const roles = await user.getRoles()
    return roles.some((role) => role.slug === CTO_SLUG)
  }

  /** Super Admin and CTO — full RBAC role/permission management (non-protected roles). */
  async canManageRbac(user: User): Promise<boolean> {
    return (await this.isSuperAdmin(user)) || (await this.isCto(user))
  }

  /** Hidden system accounts (Super Admin, CTO, …). */
  async hasHiddenSystemRole(user: User): Promise<boolean> {
    const roles = await user.getRoles()
    return roles.some((role) => role.isSystem && role.isHidden)
  }

  async usesFullPageMemberEdit(user: User): Promise<boolean> {
    if (await this.isSuperAdmin(user)) {
      return true
    }

    if (await this.isEmployee(user)) {
      return true
    }

    const role = await this.primaryRole(user)
    return isPortalStaffSlug(role?.slug ?? '')
  }

  async canSeeRoleHierarchyInfo(user: User): Promise<boolean> {
    if (await this.canManageRbac(user)) {
      return true
    }

    return this.isTopTierActor(await this.primaryRoleLevel(user))
  }

  async primaryRole(user: User): Promise<Role | null> {
    const roles = await user.getRoles()
    if (roles.length === 0) {
      return null
    }

    return roles.reduce((best, role) => (role.hierarchyLevel < best.hierarchyLevel ? role : best))
  }

  async primaryRoleLevel(user: User): Promise<number> {
    const role = await this.primaryRole(user)
    return role?.hierarchyLevel ?? 99
  }

  visibleRolesQuery(actorLevel: number) {
    return Role.query()
      .where('is_hidden', false)
      .where('is_system', false)
      .where('role_type', 'member')
      .where('hierarchy_level', '>', actorLevel)
      .orderBy('hierarchy_level', 'asc')
  }

  async assignableRolesFor(_actor: User, actorLevel: number) {
    return this.visibleRolesQuery(actorLevel)
  }

  async assignableRoleSlugs(actor: User, actorLevel: number): Promise<MemberTierSlug[]> {
    const roles = await this.assignableRolesFor(actor, actorLevel)
    const slugSet = new Set<string>(MEMBER_TIER_SLUGS)

    return roles
      .map((role) => role.slug)
      .filter((slug): slug is MemberTierSlug => slugSet.has(slug))
  }

  async assignableAdminRoleSlugs(actor: User): Promise<string[]> {
    const access = await permissions.createAccessFor(actor)
    if (!access.allows('member.createAdmin')) {
      return []
    }

    if (!(await this.isStaff(actor))) {
      return []
    }

    return [STAFF_ADMIN_SLUG]
  }

  async assignableEmployeeRoleSlugs(actor: User): Promise<EmployeeTierSlug[]> {
    const access = await permissions.createAccessFor(actor)
    if (!access.allows('employee.create') || !(await this.isStaff(actor))) {
      return []
    }

    return [...EMPLOYEE_TIER_SLUGS]
  }

  async canAssignRole(actor: User, role: Role, actorLevel: number): Promise<boolean> {
    if (role.isHidden || role.isSystem) {
      return false
    }

    if (role.roleType === 'employee') {
      const access = await permissions.createAccessFor(actor)
      if (!access.allows('employee.create') || !(await this.isStaff(actor))) {
        return false
      }

      return (EMPLOYEE_TIER_SLUGS as readonly string[]).includes(role.slug)
    }

    if (role.slug === STAFF_ADMIN_SLUG && role.roleType === 'staff') {
      const access = await permissions.createAccessFor(actor)
      return access.allows('member.createAdmin')
    }

    if (role.roleType !== 'member') {
      return false
    }

    return role.hierarchyLevel > actorLevel
  }

  async canCreateMemberTier(
    actor: User,
    actorLevel: number,
    tierSlug: MemberTierSlug
  ): Promise<boolean> {
    const role = await Role.query()
      .where('slug', tierSlug)
      .where('is_hidden', false)
      .where('is_system', false)
      .first()

    if (!role) {
      return false
    }

    return this.canAssignRole(actor, role, actorLevel)
  }

  async isEmployee(user: User): Promise<boolean> {
    const role = await this.primaryRole(user)
    return role?.roleType === 'employee'
  }

  async isStaff(user: User): Promise<boolean> {
    if (await this.isSuperAdmin(user)) {
      return true
    }

    const role = await this.primaryRole(user)
    return role?.roleType === 'staff'
  }

  /** Network member tree nodes — member tiers and portal admin only (not employees or super admin). */
  async appearsInMemberTree(user: User): Promise<boolean> {
    if (await this.isSuperAdmin(user)) {
      return false
    }

    const role = await this.primaryRole(user)
    if (!role || role.isHidden || role.isSystem) {
      return false
    }

    if (role.roleType === 'employee') {
      return false
    }

    if (role.roleType === 'staff') {
      return role.slug === STAFF_ADMIN_SLUG
    }

    return role.roleType === 'member'
  }

  /** Staff employees and super admin open the tree empty — search to navigate. */
  async treeStartsEmpty(actor: User): Promise<boolean> {
    if (await this.isSuperAdmin(actor)) {
      return true
    }

    return await this.isEmployee(actor)
  }

  /** Tree anchor for internal staff — portal admin account, not the logged-in employee. */
  async networkTreeRootUser(actor: User): Promise<User> {
    if (await this.appearsInMemberTree(actor)) {
      return actor
    }

    const admin = await User.query()
      .whereHas('roles', (roleQuery) => {
        roleQuery
          .where('slug', STAFF_ADMIN_SLUG)
          .where('role_type', 'staff')
          .where('is_hidden', false)
          .where('is_system', false)
      })
      .orderBy('id', 'asc')
      .first()

    return admin ?? actor
  }

  /** Limit tree listings to network members (exclude employees and super admin). */
  scopeMemberTreeUsers(
    query: ModelQueryBuilderContract<typeof User>
  ): ModelQueryBuilderContract<typeof User> {
    return query.whereRaw(
      `(
        SELECT CASE
          WHEN r.role_type = 'member' THEN 1
          WHEN r.role_type = 'staff' AND r.slug = ? THEN 1
          ELSE 0
        END
        FROM user_roles ur
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = users.id
          AND r.is_hidden = false
          AND r.is_system = false
        ORDER BY r.hierarchy_level ASC
        LIMIT 1
      ) = 1`,
      [STAFF_ADMIN_SLUG]
    )
  }

  /** Admin / Super Admin / employees see every member at a tier; distributors see direct children only. */
  networkWideMemberAccess(isSuperAdmin: boolean, actorRole: Role | null): boolean {
    if (isSuperAdmin) {
      return true
    }

    if (!actorRole) {
      return false
    }

    return (
      (actorRole.roleType === 'staff' && isPortalStaffSlug(actorRole.slug)) ||
      actorRole.roleType === 'employee'
    )
  }

  visibleMemberTierSlugs(
    actorRoleSlug: string,
    actorLevel: number,
    actorRole?: Role | null
  ): MemberTierSlug[] {
    if (actorRole?.roleType === 'employee') {
      return [...MEMBER_TIER_SLUGS]
    }

    if (actorRoleSlug === 'retailer') {
      return []
    }

    return MEMBER_TIER_SLUGS.filter((slug) => {
      const tierLevel = this.#tierLevelForSlug(slug)
      return tierLevel !== null && tierLevel > actorLevel
    })
  }

  visibleEmployeeTierSlugs(): EmployeeTierSlug[] {
    return [...EMPLOYEE_TIER_SLUGS]
  }

  #tierLevelForSlug(slug: MemberTierSlug): number | null {
    const levels: Record<MemberTierSlug, number> = {
      super_distributor: 20,
      master_distributor: 30,
      distributor: 40,
      retailer: 50,
    }
    return levels[slug] ?? null
  }

  seesAllTierMembers(
    isSuperAdmin: boolean,
    actorRoleSlug: string,
    actorRole?: Role | null
  ): boolean {
    if (actorRole) {
      return this.networkWideMemberAccess(isSuperAdmin, actorRole)
    }

    return isSuperAdmin || isPortalStaffSlug(actorRoleSlug)
  }

  seesFullNetworkMembers(
    isSuperAdmin: boolean,
    actorRoleSlug: string,
    actorRole?: Role | null
  ): boolean {
    return this.seesAllTierMembers(isSuperAdmin, actorRoleSlug, actorRole)
  }

  /**
   * Members list for a tier page.
   * Must stay synchronous — awaiting a Lucid builder auto-executes the query.
   */
  membersTierListQuery(
    actor: User,
    roleSlug: MemberTierSlug,
    isSuperAdmin: boolean,
    actorRole: Role | null
  ): ModelQueryBuilderContract<typeof User> {
    let query = scopeNetworkVisibleMembers(User.query())
      .preload('parent', preloadMemberListParent)
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('created_at', 'desc')

    query = this.withPrimaryRoleSlug(query, roleSlug)
    query = this.withPrimaryRoleType(query, 'member')

    if (this.networkWideMemberAccess(isSuperAdmin, actorRole)) {
      return query.whereNot('users.id', actor.id)
    }

    return query.where('parent_id', actor.id).whereNot('users.id', actor.id)
  }

  roleTierListQuery(roleSlug: string, actor: User): ModelQueryBuilderContract<typeof User> {
    let query = scopeNetworkVisibleMembers(User.query())
      .preload('parent', preloadMemberListParent)
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('created_at', 'desc')
      .whereRaw(
        `(
          SELECT r.slug
          FROM user_roles ur
          INNER JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = users.id
            AND r.is_hidden = false
            AND r.is_system = false
          ORDER BY r.hierarchy_level ASC
          LIMIT 1
        ) = ?`,
        [roleSlug]
      )

    if (roleSlug !== STAFF_ADMIN_SLUG) {
      query = query.whereNot('users.id', actor.id)
    }

    return query
  }

  async nextHierarchyLevelBelow(level: number): Promise<number | null> {
    const role = await Role.query()
      .where('is_hidden', false)
      .where('is_system', false)
      .where('hierarchy_level', '>', level)
      .orderBy('hierarchy_level', 'asc')
      .first()

    return role?.hierarchyLevel ?? null
  }

  async downlineUserIds(actor: User, actorLevel: number, isTopTier: boolean): Promise<number[]> {
    const isSuperAdmin = await this.isSuperAdmin(actor)

    if (isSuperAdmin || isTopTier) {
      const users = await User.query()
        .whereNotExists((sub) => {
          sub
            .from('user_roles')
            .join('roles', 'roles.id', 'user_roles.role_id')
            .whereRaw('user_roles.user_id = users.id')
            .where('roles.is_system', true)
            .where('roles.is_hidden', true)
        })
        .whereRaw(
          `(SELECT MIN(r.hierarchy_level) FROM user_roles ur INNER JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = users.id) > ?`,
          [actorLevel]
        )
        .select('id')
      return [actor.id, ...users.map((u) => u.id)]
    }

    const users = await User.query()
      .whereRaw(
        `users.id IN (
          WITH RECURSIVE downline AS (
            SELECT id FROM users WHERE parent_id = ?
            UNION ALL
            SELECT u.id FROM users u
            INNER JOIN downline d ON u.parent_id = d.id
          )
          SELECT id FROM downline
        )`,
        [actor.id]
      )
      .select('id')

    return [actor.id, ...users.map((u) => u.id)]
  }

  async canManageRole(actor: User, role: Role, actorLevel: number): Promise<boolean> {
    if (role.isProtected) {
      return false
    }

    if (await this.canManageRbac(actor)) {
      return true
    }

    if (role.roleType === 'staff') {
      return false
    }

    if (role.roleType === 'employee') {
      return this.isTopTierActor(actorLevel)
    }

    if (role.hierarchyLevel <= actorLevel) {
      return false
    }

    if (await this.isTopTierActor(actorLevel)) {
      return true
    }

    const nextLevel = await this.nextHierarchyLevelBelow(actorLevel)
    return nextLevel !== null && role.hierarchyLevel === nextLevel
  }

  async canAccessMember(actor: User, targetUserId: number): Promise<boolean> {
    if (actor.id === targetUserId) {
      return true
    }

    const target = await User.find(targetUserId)
    if (!target) {
      return false
    }

    if (target.isDeactivated) {
      const access = await permissions.createAccessFor(actor)
      if (!access.allows('member.deactivate')) {
        return false
      }
    }

    if (await this.isSuperAdmin(actor)) {
      if (await this.isSuperAdmin(target)) {
        return false
      }

      const actorLevel = await this.primaryRoleLevel(actor)
      const targetLevel = await this.primaryRoleLevel(target)
      return targetLevel > actorLevel
    }

    const actorRole = await this.primaryRole(actor)
    if (actorRole?.roleType === 'employee') {
      const targetRole = await this.primaryRole(target)
      return targetRole?.roleType === 'member' || targetRole?.roleType === 'employee'
    }

    if (actorRole?.roleType === 'staff' && isPortalStaffSlug(actorRole.slug)) {
      if (await this.hasHiddenSystemRole(target)) {
        return false
      }

      const targetRole = await this.primaryRole(target)
      if (targetRole?.slug === STAFF_ADMIN_SLUG && targetRole.roleType === 'staff') {
        return actor.id !== targetUserId
      }

      const actorLevel = await this.primaryRoleLevel(actor)
      const targetLevel = await this.primaryRoleLevel(target)
      return targetLevel > actorLevel
    }

    return this.isInDownline(actor.id, targetUserId)
  }

  /** Transfer / revert / lock / unlock — same reach as member access, never on self. */
  async canManageMemberWallet(actor: User, targetUserId: number): Promise<boolean> {
    if (actor.id === targetUserId) {
      return false
    }

    if (await this.isEmployee(actor)) {
      return false
    }

    return this.canAccessMember(actor, targetUserId)
  }

  visibleMemberRoots(
    actor: User,
    isSuperAdmin: boolean,
    topLevel: number
  ): ModelQueryBuilderContract<typeof User> {
    const query = scopeNetworkVisibleMembers(User.query())
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('created_at', 'desc')

    if (isSuperAdmin) {
      return query.whereRaw(
        `(
          SELECT MIN(r.hierarchy_level)
          FROM user_roles ur
          INNER JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = users.id
            AND r.is_hidden = false
            AND r.is_system = false
        ) = ?`,
        [topLevel]
      )
    }

    return query.where('parent_id', actor.id)
  }

  withPrimaryRoleSlug(
    query: ModelQueryBuilderContract<typeof User>,
    roleSlug: string
  ): ModelQueryBuilderContract<typeof User> {
    return query.whereRaw(
      `(
        SELECT r.slug
        FROM user_roles ur
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = users.id
          AND r.is_hidden = false
          AND r.is_system = false
        ORDER BY r.hierarchy_level ASC
        LIMIT 1
      ) = ?`,
      [roleSlug]
    )
  }

  withPrimaryRoleType(
    query: ModelQueryBuilderContract<typeof User>,
    roleType: RoleType
  ): ModelQueryBuilderContract<typeof User> {
    return query.whereRaw(
      `(
        SELECT r.role_type
        FROM user_roles ur
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = users.id
          AND r.is_hidden = false
          AND r.is_system = false
        ORDER BY r.hierarchy_level ASC
        LIMIT 1
      ) = ?`,
      [roleType]
    )
  }

  treeScopeMembersQuery(
    actor: User,
    roleSlug: 'super_distributor' | 'master_distributor' | 'distributor',
    parentId: number | undefined,
    context: {
      isSuperAdmin: boolean
      actorLevel: number
      targetRoleLevel: number
    }
  ): ModelQueryBuilderContract<typeof User> {
    let query: ModelQueryBuilderContract<typeof User>

    if (parentId !== undefined) {
      query = scopeNetworkVisibleMembers(User.query()).where('parent_id', parentId)
    } else if (context.isSuperAdmin) {
      query = scopeNetworkVisibleMembers(
        this.membersSearchQuery(actor, context.actorLevel, true)
      ).whereRaw(
        `(
          SELECT MIN(r.hierarchy_level)
          FROM user_roles ur
          INNER JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = users.id
            AND r.is_hidden = false
            AND r.is_system = false
        ) = ?`,
        [context.targetRoleLevel]
      )
    } else {
      query = scopeNetworkVisibleMembers(User.query()).where('parent_id', actor.id)
    }

    return this.withPrimaryRoleSlug(query, roleSlug)
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('full_name', 'asc')
  }

  parentCandidateMembersQuery(
    actor: User,
    roleSlug: 'super_distributor' | 'master_distributor' | 'distributor',
    context: {
      isSuperAdmin: boolean
      actorLevel: number
      actorRoleSlug: string
      targetRoleLevel: number
    }
  ): ModelQueryBuilderContract<typeof User> {
    if (!this.seesFullNetworkMembers(context.isSuperAdmin, context.actorRoleSlug)) {
      return scopeNetworkVisibleMembers(User.query()).whereRaw('0 = 1')
    }

    const query = scopeNetworkVisibleMembers(
      this.membersSearchQuery(actor, context.actorLevel, context.isSuperAdmin, null)
    ).whereRaw(
      `(
        SELECT MIN(r.hierarchy_level)
        FROM user_roles ur
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = users.id
          AND r.is_hidden = false
          AND r.is_system = false
      ) = ?`,
      [context.targetRoleLevel]
    )

    return this.withPrimaryRoleSlug(query, roleSlug)
      .preload('roles', (q) => q.where('is_hidden', false))
      .orderBy('full_name', 'asc')
  }

  async isInDownline(actorId: number, targetUserId: number): Promise<boolean> {
    if (actorId === targetUserId) return true

    const result = await User.query()
      .whereRaw(
        `users.id IN (
          WITH RECURSIVE downline AS (
            SELECT id FROM users WHERE parent_id = ?
            UNION ALL
            SELECT u.id FROM users u
            INNER JOIN downline d ON u.parent_id = d.id
          )
          SELECT id FROM downline
        )`,
        [actorId]
      )
      .where('users.id', targetUserId)
      .first()

    return result !== null
  }

  membersSearchQuery(
    actor: User,
    actorLevel: number,
    isSuperAdmin: boolean,
    actorRole: Role | null = null
  ): ModelQueryBuilderContract<typeof User> {
    const query = scopeNetworkVisibleMembers(User.query())
      .whereNot('users.id', actor.id)
      .whereNotExists((sub) => {
        sub
          .from('user_roles')
          .join('roles', 'roles.id', 'user_roles.role_id')
          .whereRaw('user_roles.user_id = users.id')
          .where('roles.is_system', true)
          .where('roles.is_hidden', true)
      })

    let scoped = this.scopeMemberTreeUsers(query)

    if (actorRole?.roleType === 'employee') {
      scoped = this.withPrimaryRoleType(scoped, 'member')
    }

    if (this.networkWideMemberAccess(isSuperAdmin, actorRole)) {
      return scoped.whereRaw(
        `(
          SELECT MIN(r.hierarchy_level)
          FROM user_roles ur
          INNER JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = users.id
            AND r.is_hidden = false
            AND r.is_system = false
        ) > ?`,
        [actorLevel]
      )
    }

    return scoped.whereRaw(
      `users.id IN (
        WITH RECURSIVE downline AS (
          SELECT id FROM users WHERE parent_id = ?
          UNION ALL
          SELECT u.id FROM users u
          INNER JOIN downline d ON u.parent_id = d.id
        )
        SELECT id FROM downline
      )`,
      [actor.id]
    )
  }
}
