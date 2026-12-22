import type { HttpContext } from '@adonisjs/core/http'
import { errors as vineErrors } from '@vinejs/vine'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import { DateTime } from 'luxon'
import Role from '#models/role'
import User from '#models/user'
import Account from '#models/account'
import AccountFavorite from '#models/account_favorite'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import AccountStatusService from '#services/members/account_status_service'
import AccountPasswordSetupService from '#services/auth/account_password_setup_service'
import ActivityLogService from '#services/activity/activity_log_service'
import WalletLedgerService from '#services/wallet/wallet_ledger_service'
import { ActivityActions } from '#constants/activity/activity_actions'
import { memberTierFromPathSegment } from '#constants/members/member_tiers'
import { STAFF_ADMIN_LIST, STAFF_ADMIN_SLUG } from '#constants/members/staff_tiers'
import { MEMBERS_PAGE_SIZE } from '#constants/members/members_pagination'
import { applyMemberListSearch } from '#helpers/members/member_list_search'
import { canCreateRoleWithAccess } from '#helpers/members/member_create_access'
import { memberListReturnPathForRoleSlug } from '#helpers/members/member_list_return_path'
import { serializeMemberRow, primaryVisibleRole } from '#helpers/members/serialize_member'
import { generateTemporaryPassword } from '#helpers/auth/generate_temporary_password'
import { updateUserProfilePicture } from '#helpers/members/update_user_profile_picture'
import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import {
  getMinimumAccountBalancePaise,
  spendableAfterFloorPaise,
} from '#helpers/wallet/minimum_account_balance'
import { countNetworkVisibleChildren } from '#helpers/members/network_visible_members'
import {
  canViewWalletLockedBreakdown,
  walletBalancePayloadForViewer,
} from '#helpers/wallet/wallet_locked_visibility'
import { permissions } from '#start/permissions'
import {
  memberCreateValidator,
  memberCreateValidateValidator,
} from '#validators/members/member_create'
import { accountStatusReasonValidator } from '#validators/members/account_status'
import {
  resetTpinValidator,
  updateMemberParentValidator,
  updateMemberProfileValidator,
  updateMemberRoleValidator,
} from '#validators/members/admin_user'
import { profilePictureValidator } from '#validators/dashboard/profile'

function vineFieldErrors(error: InstanceType<typeof vineErrors.E_VALIDATION_ERROR>) {
  const errors: Record<string, string> = {}
  for (const message of error.messages) {
    if (!errors[message.field]) {
      errors[message.field] = message.message
    }
  }
  return errors
}

function memberEditSection(url: string) {
  const path = url.split('?')[0] ?? url
  if (path.endsWith('/password')) return 'password'
  if (path.endsWith('/2fa')) return '2fa'
  if (path.endsWith('/tpin')) return 'tpin'
  if (path.endsWith('/parent')) return 'parent'
  if (path.endsWith('/role')) return 'role'
  return 'details'
}

export default class MembersController {
  private hierarchy = new UserHierarchyService()

  async index({ response }: HttpContext) {
    return response.redirect().toPath('/members/tree')
  }

  async tree({ inertia, auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    const root = await this.hierarchy.networkTreeRootUser(actor)
    await root.load('roles', (q) => q.where('is_hidden', false))
    const startsEmpty = await this.hierarchy.treeStartsEmpty(actor)

    const access = await permissions.createAccessFor(actor)
    return inertia.render('members/tree', {
      startsEmpty,
      actorId: actor.id,
      membersReadOnly: await this.hierarchy.isEmployee(actor),
      showWalletColumn:
        access.allows('account.downlineView') || access.allows('account.viewMemberBalance'),
      showDownlineSummaryAction: access.allows('account.viewMemberDownlineSummary'),
      root: startsEmpty
        ? null
        : {
            id: root.id,
            fullName: root.fullName,
            email: root.email,
            roleName: primaryVisibleRole(root)?.name ?? null,
            childCount: await countNetworkVisibleChildren(root.id),
            isLocked: root.isLocked,
            isDeactivated: root.isDeactivated,
          },
    })
  }

  async admins(ctx: HttpContext) {
    const actor = ctx.auth.getUserOrFail()
    if (!(await this.hierarchy.isStaff(actor))) {
      return ctx.response.redirect().toPath('/forbidden')
    }

    return this.renderRoleList(ctx, {
      roleSlug: STAFF_ADMIN_SLUG,
      title: STAFF_ADMIN_LIST.label,
      pathSegment: STAFF_ADMIN_LIST.pathSegment,
      listBasePath: '/members',
      membersReadOnly: false,
      exportPermission: 'member.export',
      createHref: '/members/create?role=admin',
    })
  }

  async exportAdmins(ctx: HttpContext) {
    return this.exportRoleList(ctx, STAFF_ADMIN_SLUG, 'admins')
  }

  async tier(ctx: HttpContext) {
    const tier = memberTierFromPathSegment(String(ctx.params.tierPath ?? ''))
    if (!tier) {
      return ctx.response.redirect().toPath('/members/tree')
    }

    const actor = ctx.auth.getUserOrFail()
    const actorRole = await this.hierarchy.primaryRole(actor)
    const visible = this.hierarchy.visibleMemberTierSlugs(
      actorRole?.slug ?? '',
      actorRole?.hierarchyLevel ?? 99,
      actorRole
    )
    if (!visible.includes(tier.slug) && !(await this.hierarchy.isStaff(actor))) {
      return ctx.response.redirect().toPath('/forbidden')
    }

    return this.renderRoleList(ctx, {
      roleSlug: tier.slug,
      title: `${tier.label}s`,
      pathSegment: tier.pathSegment,
      listBasePath: '/members',
      membersReadOnly: false,
      exportPermission: 'member.export',
      createHref: `/members/create?role=${tier.slug}`,
    })
  }

  async exportTier(ctx: HttpContext) {
    const tier = memberTierFromPathSegment(String(ctx.params.tierPath ?? ''))
    if (!tier) {
      return ctx.response.redirect().toPath('/members/tree')
    }
    return this.exportRoleList(ctx, tier.slug, tier.pathSegment)
  }

  async search({ auth, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const query = String(request.input('q', '')).trim()
    if (query.length < 2) {
      return response.json([])
    }

    const actorRole = await this.hierarchy.primaryRole(actor)
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    const isSuperAdmin = await this.hierarchy.isSuperAdmin(actor)

    const users = await applyMemberListSearch(
      this.hierarchy
        .membersSearchQuery(actor, actorLevel, isSuperAdmin, actorRole)
        .preload('roles', (q) => q.where('is_hidden', false)),
      query
    )
      .orderBy('full_name', 'asc')
      .limit(20)

    return response.json(users.map((user) => serializeMemberRow(user)))
  }

  async create({ inertia, auth, request, response, session }: HttpContext) {
    const roleSlug = String(request.input('role', '')).trim()
    if (!roleSlug) {
      session.flash('error', 'Choose which type of member to create.')
      return response.redirect().toPath('/members/tree')
    }

    const actor = auth.getUserOrFail()
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    const access = await permissions.createAccessFor(actor)
    const role = await Role.query()
      .where('slug', roleSlug)
      .where('is_hidden', false)
      .where('is_system', false)
      .first()

    if (
      !role ||
      !canCreateRoleWithAccess(role, access) ||
      !(await this.hierarchy.canAssignRole(actor, role, actorLevel))
    ) {
      return response.redirect().toPath('/forbidden')
    }

    return inertia.render('members/create', {
      role: { id: role.id, name: role.name, slug: role.slug },
      returnPath: memberListReturnPathForRoleSlug(role.slug),
      canGrantCreateAdmin: role.slug === STAFF_ADMIN_SLUG && access.allows('member.createAdmin'),
    })
  }

  async store({ request, response, auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    try {
      const payload = await request.validateUsing(memberCreateValidator)
      const member = await this.createMember(actor, payload, request)
      return response.json({ member })
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return response.status(422).json({ errors: vineFieldErrors(error) })
      }
      if (error instanceof Error) {
        return response.status(422).json({ errors: { form: error.message } })
      }
      throw error
    }
  }

  async validateCreate({ request, response }: HttpContext) {
    try {
      const payload = await request.validateUsing(memberCreateValidateValidator)
      const errors: Record<string, string> = {}
      if (payload.email) {
        const existing = await User.findBy('email', payload.email)
        if (existing) errors.email = 'This email is already in use.'
      }
      if (payload.phone) {
        const existing = await User.findBy('phone', payload.phone)
        if (existing) errors.phone = 'This mobile number is already in use.'
      }
      if (Object.keys(errors).length > 0) {
        return response.status(422).json({ errors })
      }
      return response.json({ valid: true })
    } catch (error) {
      if (error instanceof vineErrors.E_VALIDATION_ERROR) {
        return response.status(422).json({ errors: vineFieldErrors(error) })
      }
      throw error
    }
  }

  async edit({ inertia, auth, params, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      return response.redirect().toPath('/forbidden')
    }

    await target.load('roles', (q) => q.where('is_hidden', false))
    const role = primaryVisibleRole(target)
    const access = await permissions.createAccessFor(actor)
    const employeesReadOnly = await this.hierarchy.isEmployee(actor)
    const canUpdate = access.allows('member.update') && !employeesReadOnly
    const canChangeRole = access.allows('member.changeRole') && !employeesReadOnly
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    const assignableRoles = canChangeRole
      ? await this.hierarchy.assignableRolesFor(actor, actorLevel)
      : []
    const parent = target.parentId
      ? await User.query()
          .where('id', target.parentId)
          .preload('roles', (q) => q.where('is_hidden', false))
          .first()
      : null

    return inertia.render('members/edit', {
      member: {
        id: target.id,
        fullName: target.fullName,
        email: target.email,
        phone: target.phone,
        state: target.state,
        city: target.city,
        pincode: target.pincode,
        address: target.address,
        roleName: role?.name ?? null,
        roleSlug: role?.slug ?? null,
        status: serializeMemberRow(target).status,
        parentId: target.parentId,
        mustChangePassword: target.mustChangePassword,
        hasTpin: Boolean(target.tpin),
        isTwoFactorEnabled: target.isTwoFactorEnabled,
        isLocked: target.isLocked,
        isDeactivated: target.isDeactivated,
      },
      parent: parent
        ? {
            id: parent.id,
            fullName: parent.fullName,
            email: parent.email,
            roleName: primaryVisibleRole(parent)?.name ?? null,
          }
        : null,
      section: memberEditSection(request.url()),
      returnPath: memberListReturnPathForRoleSlug(role?.slug),
      membersReadOnly: employeesReadOnly,
      canUpdate,
      canChangeParent: canUpdate,
      canChangeRole,
      roleChangeOptions: assignableRoles
        .filter((item) =>
          ['super_distributor', 'master_distributor', 'distributor', 'retailer'].includes(item.slug)
        )
        .map((item) => ({ slug: item.slug, name: item.name })),
      canReset2fa: access.allows('member.reset2fa') && !employeesReadOnly,
      canResetTpin: access.allows('member.resetTpin') && !employeesReadOnly,
      canResendInvite: access.allows('member.resendInvite') && !employeesReadOnly,
    })
  }

  async editJson(ctx: HttpContext) {
    return this.edit(ctx)
  }

  async updateProfile({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const payload = await updateMemberProfileValidator.validate(request.all(), {
      meta: { userId: target.id },
    })
    target.merge({
      fullName: payload.fullName ?? target.fullName,
      email: payload.email ?? target.email,
      phone: payload.phone ?? target.phone,
      state: payload.state ?? target.state,
      city: payload.city ?? target.city,
      pincode: payload.pincode ?? target.pincode,
      address: payload.address ?? target.address,
    })
    await target.save()

    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.memberUpdate,
      description: `Updated member ${target.email}`,
      meta: { targetId: target.id },
      request,
    })

    session.flash('success', 'Member profile updated.')
    return response.redirect().back()
  }

  async parentCandidates({ auth, params, request, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      return response.forbidden({ message: 'Access denied' })
    }

    const q = String(request.input('q', '')).trim()
    const actorRole = await this.hierarchy.primaryRole(actor)
    const query = this.hierarchy.membersSearchQuery(
      actor,
      actorRole?.hierarchyLevel ?? 99,
      await this.hierarchy.isSuperAdmin(actor),
      actorRole
    )
    const users = await applyMemberListSearch(
      query.preload('roles', (r) => r.where('is_hidden', false)).whereNot('users.id', target.id),
      q
    ).limit(20)

    return response.json(users.map((user) => serializeMemberRow(user)))
  }

  async updateParent({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const payload = await request.validateUsing(updateMemberParentValidator)
    if (payload.parentId === target.id) {
      session.flash('error', 'A member cannot be their own parent.')
      return response.redirect().back()
    }
    if (!(await this.hierarchy.canAccessMember(actor, payload.parentId))) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    target.parentId = payload.parentId
    await target.save()
    session.flash('success', 'Parent updated.')
    return response.redirect().back()
  }

  async changeRole({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const payload = await request.validateUsing(updateMemberRoleValidator)
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    const role = await Role.query()
      .where('slug', payload.roleSlug)
      .where('is_hidden', false)
      .where('is_system', false)
      .first()

    if (!role || !(await this.hierarchy.canAssignRole(actor, role, actorLevel))) {
      session.flash('error', 'You cannot assign that role.')
      return response.redirect().back()
    }

    await target.related('roles').sync([role.id])
    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.memberRoleChange,
      description: `Changed role for ${target.email} to ${role.name}`,
      meta: { targetId: target.id },
      request,
    })
    session.flash('success', 'Role updated.')
    return response.redirect().back()
  }

  async resetPassword({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    target.password = generateTemporaryPassword()
    target.mustChangePassword = true
    await target.save()
    const issued = await AccountPasswordSetupService.issue(target, 'admin_reset')

    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.memberUpdate,
      description: `Issued password reset for ${target.email}`,
      meta: { targetId: target.id },
      request,
    })

    session.flash('success', `Password reset link: ${issued.path}`)
    return response.redirect().back()
  }

  async updatePicture({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const { profilePicture } = await request.validateUsing(profilePictureValidator)
    await updateUserProfilePicture(target, profilePicture)
    session.flash('success', 'Profile picture updated.')
    return response.redirect().back()
  }

  async resetTwoFactor({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    await target.disableTwoFactor()
    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.resetTwoFactor,
      description: `Reset 2FA for ${target.email}`,
      meta: { targetId: target.id },
      request,
    })
    session.flash('success', 'Two-factor authentication reset.')
    return response.redirect().back()
  }

  async resetTpin({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    const payload = await request.validateUsing(resetTpinValidator)
    target.tpin = await hash.make(payload.newTpin)
    target.tpinChangedAt = DateTime.now()
    await target.save()

    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.resetTpin,
      description: `Reset TPIN for ${target.email}`,
      meta: { targetId: target.id },
      request,
    })
    session.flash('success', 'Transaction PIN reset.')
    return response.redirect().back()
  }

  async resendInvite({ auth, params, request, response, session }: HttpContext) {
    const actor = auth.getUserOrFail()
    const target = await this.resolveMember(actor, params.id)
    if (!target) {
      session.flash('error', 'Access denied.')
      return response.redirect().back()
    }

    if (!target.mustChangePassword) {
      session.flash('error', 'This member has already set a password.')
      return response.redirect().back()
    }

    const issued = await AccountPasswordSetupService.issue(target, 'activation')
    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.resendInvite,
      description: `Resent invite to ${target.email}`,
      meta: { targetId: target.id },
      request,
    })
    session.flash('success', `Invite resent: ${issued.path}`)
    return response.redirect().back()
  }

  async lock(ctx: HttpContext) {
    return this.changeStatus(ctx, 'lock')
  }

  async unlock(ctx: HttpContext) {
    return this.changeStatus(ctx, 'unlock')
  }

  async deactivate(ctx: HttpContext) {
    return this.changeStatus(ctx, 'deactivate')
  }

  async reactivate(ctx: HttpContext) {
    return this.changeStatus(ctx, 'reactivate')
  }

  async wallet({ auth, params, response }: HttpContext) {
    const actor = auth.getUserOrFail()
    const targetId = Number(params.id)

    if (!(await this.hierarchy.canAccessMember(actor, targetId)) || actor.id === targetId) {
      return response.forbidden({ message: 'Access denied' })
    }

    const target = await User.query()
      .where('id', targetId)
      .preload('roles', (q) => q.where('is_hidden', false))
      .firstOrFail()

    const wallet = await WalletLedgerService.getOrCreate(targetId)
    const access = await permissions.createAccessFor(actor)
    const actorWallet = await WalletLedgerService.getOrCreate(actor.id)
    const canManageWallet = await this.hierarchy.canManageMemberWallet(actor, targetId)
    const canViewLockedBreakdown = canViewWalletLockedBreakdown(access)
    const minimumBalancePaise = await getMinimumAccountBalancePaise()
    const maxTransferPaise = spendableAfterFloorPaise(
      walletSpendablePaise(actorWallet),
      minimumBalancePaise
    )
    const isFavorite = Boolean(
      await AccountFavorite.query()
        .where('user_id', actor.id)
        .where('favorite_user_id', targetId)
        .first()
    )

    return response.json({
      member: {
        id: target.id,
        email: target.email,
        fullName: target.fullName,
        roleName: primaryVisibleRole(target)?.name ?? null,
      },
      wallet: {
        ...walletBalancePayloadForViewer(wallet, canViewLockedBreakdown),
        totalBalance: coerceWalletPaise(wallet.balance),
      },
      maxTransferPaise,
      isFavorite,
      permissions: {
        transfer: !target.isDeactivated && canManageWallet && access.allows('account.transfer'),
        revert: !target.isDeactivated && canManageWallet && access.allows('account.revert'),
        lock: !target.isDeactivated && canManageWallet && access.allows('account.lock'),
        unlock: !target.isDeactivated && canManageWallet && access.allows('account.unlock'),
        favoriteManage: canManageWallet && access.allows('account.favoriteManage'),
      },
    })
  }

  async downlineSummary({ auth, params, response }: HttpContext) {
    const viewer = auth.getUserOrFail()
    const subjectId = Number(params.id)
    if (!(await this.hierarchy.canAccessMember(viewer, subjectId))) {
      return response.forbidden({ message: 'Access denied' })
    }

    const subject = await User.findOrFail(subjectId)
    await subject.load('roles', (q) => q.where('is_hidden', false))
    const downlineIds = await this.collectDownlineIds(subject.id)
    const members = downlineIds.length
      ? await User.query()
          .whereIn('id', downlineIds)
          .preload('roles', (q) => q.where('is_hidden', false))
      : []

    const roleBreakdown: Record<string, number> = {}
    for (const member of members) {
      const name = primaryVisibleRole(member)?.name ?? 'Member'
      roleBreakdown[name] = (roleBreakdown[name] ?? 0) + 1
    }

    const access = await permissions.createAccessFor(viewer)
    const canViewBalances = access.allows('account.viewMemberBalance')
    let walletTotal = 0
    if (canViewBalances && downlineIds.length > 0) {
      const accounts = await Account.query().whereIn('user_id', downlineIds)
      walletTotal = accounts.reduce((sum, account) => sum + coerceWalletPaise(account.balance), 0)
    }

    return response.json({
      stats: {
        members: members.length,
        walletTotalPaise: canViewBalances ? walletTotal : null,
      },
      roleBreakdown,
      subject: {
        id: subject.id,
        fullName: subject.fullName,
        email: subject.email,
        roleLabel: primaryVisibleRole(subject)?.name ?? null,
      },
    })
  }

  private async renderRoleList(
    ctx: HttpContext,
    options: {
      roleSlug: string
      title: string
      pathSegment: string
      listBasePath: string
      membersReadOnly: boolean
      exportPermission: string
      createHref: string
    }
  ) {
    const actor = ctx.auth.getUserOrFail()
    const page = Math.max(1, Number(ctx.request.input('page', 1)) || 1)
    const searchQuery = String(ctx.request.input('q', '')).trim()
    const actorRole = await this.hierarchy.primaryRole(actor)
    const isSuperAdmin = await this.hierarchy.isSuperAdmin(actor)
    const access = await permissions.createAccessFor(actor)

    let query =
      options.roleSlug === STAFF_ADMIN_SLUG ||
      options.roleSlug === 'operation_supervisor' ||
      options.roleSlug === 'finance_manager' ||
      options.roleSlug === 'kyc_manager'
        ? this.hierarchy.roleTierListQuery(options.roleSlug, actor)
        : this.hierarchy.membersTierListQuery(
            actor,
            options.roleSlug as
              'super_distributor' | 'master_distributor' | 'distributor' | 'retailer',
            isSuperAdmin,
            actorRole
          )

    query = applyMemberListSearch(query, searchQuery)
    const paginated = await query.paginate(page, MEMBERS_PAGE_SIZE)
    const showWallet =
      access.allows('account.downlineView') || access.allows('account.viewMemberBalance')
    const pageUsers = paginated.all()
    const balances = showWallet ? await this.walletBalancesByUserId(pageUsers.map((u) => u.id)) : {}
    const childCounts = await this.childCountsByUserId(pageUsers.map((u) => u.id))

    return ctx.inertia.render('members/tier', {
      title: options.title,
      pathSegment: options.pathSegment,
      listBasePath: options.listBasePath,
      membersReadOnly: options.membersReadOnly || (await this.hierarchy.isEmployee(actor)),
      actorId: actor.id,
      canExport: access.allows(options.exportPermission as 'member.export'),
      canCreate:
        !options.membersReadOnly &&
        (access.allows('member.create') ||
          access.allows('member.createAdmin') ||
          access.allows('employee.create')),
      createHref: options.createHref,
      showWalletColumn: showWallet,
      showDownlineSummaryAction: access.allows('account.viewMemberDownlineSummary'),
      filters: { q: searchQuery, page },
      members: {
        data: pageUsers.map((user) =>
          serializeMemberRow(user, {
            walletBalance: balances[user.id] ?? null,
            parentName: user.parent?.fullName ?? user.parent?.email ?? null,
            childCount: childCounts[user.id] ?? 0,
          })
        ),
        meta: paginated.getMeta(),
      },
    })
  }

  private async exportRoleList(ctx: HttpContext, roleSlug: string, filename: string) {
    const actor = ctx.auth.getUserOrFail()
    const actorRole = await this.hierarchy.primaryRole(actor)
    const isSuperAdmin = await this.hierarchy.isSuperAdmin(actor)
    const query =
      roleSlug === STAFF_ADMIN_SLUG ||
      roleSlug === 'operation_supervisor' ||
      roleSlug === 'finance_manager' ||
      roleSlug === 'kyc_manager'
        ? this.hierarchy.roleTierListQuery(roleSlug, actor)
        : this.hierarchy.membersTierListQuery(
            actor,
            roleSlug as 'super_distributor' | 'master_distributor' | 'distributor' | 'retailer',
            isSuperAdmin,
            actorRole
          )

    const users = await query.limit(5000)
    const lines = ['Name,Email,Phone,Role,Status']
    for (const user of users) {
      const row = serializeMemberRow(user)
      lines.push(
        [row.fullName ?? '', row.email, row.phone ?? '', row.roleName ?? '', row.status]
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(',')
      )
    }

    ctx.response.header('Content-Type', 'text/csv; charset=utf-8')
    ctx.response.header('Content-Disposition', `attachment; filename="${filename}.csv"`)
    return ctx.response.send(lines.join('\n'))
  }

  private async createMember(
    actor: User,
    entry: {
      roleSlug: string
      fullName: string
      email: string
      phone: string
      canCreateAdmin?: boolean
    },
    request: HttpContext['request']
  ) {
    const actorLevel = await this.hierarchy.primaryRoleLevel(actor)
    const role = await Role.query()
      .where('slug', entry.roleSlug)
      .where('is_hidden', false)
      .where('is_system', false)
      .firstOrFail()

    if (!(await this.hierarchy.canAssignRole(actor, role, actorLevel))) {
      throw new Error('You cannot create a user with that role.')
    }

    const trustContactInfo = role.roleType === 'staff' || role.roleType === 'employee'
    const user = await db.transaction(async (trx) => {
      const record = new User()
      record.useTransaction(trx)
      record.merge({
        fullName: entry.fullName,
        email: entry.email,
        phone: entry.phone,
        emailVerified: trustContactInfo,
        phoneVerified: trustContactInfo,
        password: generateTemporaryPassword(),
        mustChangePassword: true,
        parentId: actor.id,
      })
      await record.save()
      await record.related('roles').sync([role.id])
      return record
    })

    await WalletLedgerService.getOrCreate(user.id)
    const issued = await AccountPasswordSetupService.issue(user, 'activation')
    await user.load('roles', (q) => q.where('is_hidden', false))

    await ActivityLogService.log({
      userId: actor.id,
      action: ActivityActions.memberCreate,
      description: `Created member ${entry.email}`,
      meta: { targetEmail: entry.email, setupPath: issued.path },
      request,
    })

    return {
      ...serializeMemberRow(user),
      setupPath: issued.path,
    }
  }

  private async resolveMember(actor: User, rawId: string | number) {
    const id = Number(rawId)
    if (!Number.isFinite(id) || id <= 0) {
      return null
    }
    if (!(await this.hierarchy.canAccessMember(actor, id))) {
      return null
    }
    return User.find(id)
  }

  private async changeStatus(
    ctx: HttpContext,
    action: 'lock' | 'unlock' | 'deactivate' | 'reactivate'
  ) {
    const payload = await ctx.request.validateUsing(accountStatusReasonValidator)
    const actor = ctx.auth.getUserOrFail()
    const target = await this.resolveMember(actor, ctx.params.id)
    if (!target) {
      ctx.session.flash('error', 'Access denied.')
      return ctx.response.redirect().toPath('/members/tree')
    }
    if (actor.id === target.id) {
      ctx.session.flash('error', 'You cannot change your own account status.')
      return ctx.response.redirect().back()
    }
    if (await this.hierarchy.hasHiddenSystemRole(target)) {
      ctx.session.flash('error', 'This account cannot be changed.')
      return ctx.response.redirect().back()
    }

    try {
      await AccountStatusService[action]({
        actor,
        target,
        reason: payload.reason,
        request: ctx.request,
      })
      const statusFlash = {
        lock: 'Member locked.',
        unlock: 'Member unlocked.',
        deactivate: 'Member deactivated.',
        reactivate: 'Member reactivated.',
      } as const
      ctx.session.flash('success', statusFlash[action])
    } catch (error) {
      ctx.session.flash('error', error instanceof Error ? error.message : 'Status change failed.')
    }
    return ctx.response.redirect().back()
  }

  private async walletBalancesByUserId(userIds: number[]) {
    if (userIds.length === 0) return {}
    const accounts = await Account.query().whereIn('user_id', userIds)
    return Object.fromEntries(
      accounts.map((account) => [account.userId, coerceWalletPaise(account.balance)])
    )
  }

  private async childCountsByUserId(userIds: number[]) {
    const entries = await Promise.all(
      userIds.map(async (id) => [id, await countNetworkVisibleChildren(id)] as const)
    )
    return Object.fromEntries(entries)
  }

  private async collectDownlineIds(rootId: number) {
    const rows = await User.query()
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
        [rootId]
      )
      .select('id')
    return rows.map((row) => row.id)
  }
}
