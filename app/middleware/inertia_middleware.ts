import type { HttpContext } from '@adonisjs/core/http'
import BaseInertiaMiddleware from '@adonisjs/inertia/inertia_middleware'
import type User from '#models/user'
import { permissions, type PermissionKey } from '#start/permissions'
import UserHierarchyService from '#services/members/user_hierarchy_service'
import { MEMBER_TIER_BY_PATH } from '#constants/members/member_tiers'
import { EMPLOYEE_TIER_BY_PATH } from '#constants/members/employee_tiers'
import { STAFF_ADMIN_LIST } from '#constants/members/staff_tiers'
import Account from '#models/account'
import { coerceWalletPaise, walletSpendablePaise } from '#helpers/wallet/paise'
import { travelServicesEnabledMap } from '#helpers/travel/service_availability'

export default class InertiaMiddleware extends BaseInertiaMiddleware {
  async share(ctx: HttpContext) {
    const { session, auth } = ctx
    const user = (auth?.user as User | undefined) ?? null
    const hierarchy = new UserHierarchyService()

    let userPermissions: PermissionKey[] = []
    if (user) {
      const access = await permissions.createAccessFor(user)
      userPermissions = access.permissions() as PermissionKey[]
    }

    if (user) {
      await user.load('roles')
    }
    const primaryRole = user ? await hierarchy.primaryRole(user) : null

    return {
      appName: 'Latrix Travel',
      errors: ctx.inertia.always(this.getValidationErrors(ctx)),
      flash: ctx.inertia.always({
        error: session.flashMessages.get('error') as string | undefined,
        success: session.flashMessages.get('success') as string | undefined,
      }),
      user: user
        ? {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            state: user.state,
            city: user.city,
            pincode: user.pincode,
            address: user.address,
            profilePicture: user.profilePicture,
            initials: user.initials,
            roleName: primaryRole?.name ?? null,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified,
          }
        : null,
      userPermissions,
      travelServicesEnabled: async () => {
        if (!user) {
          return {
            flight: true,
            hotel: true,
            bus: true,
            transfer: true,
            insurance: true,
          }
        }
        return travelServicesEnabledMap()
      },
      canViewMembersMenu: async () => {
        if (!user) return false
        const access = await permissions.createAccessFor(user)
        if (!access.allows('member.view')) return false
        if (await hierarchy.isEmployee(user)) return true
        if (await hierarchy.isStaff(user)) return true
        const level = await hierarchy.primaryRoleLevel(user)
        return level < 50
      },
      memberNav: async () => {
        if (!user) return undefined
        const actorRole = await hierarchy.primaryRole(user)
        const actorLevel = actorRole?.hierarchyLevel ?? 99
        const visibleSlugs = hierarchy.visibleMemberTierSlugs(
          actorRole?.slug ?? '',
          actorLevel,
          actorRole
        )
        const isStaff = await hierarchy.isStaff(user)

        if (visibleSlugs.length === 0 && !isStaff && !(await hierarchy.isEmployee(user))) {
          return undefined
        }

        return {
          tree: { label: 'Member Tree', href: '/members/tree' },
          tiers: visibleSlugs.map((slug) => {
            const entry = Object.values(MEMBER_TIER_BY_PATH).find((tier) => tier.slug === slug)!
            return {
              slug,
              label: entry.label,
              href: `/members/${entry.pathSegment}`,
            }
          }),
          admins: isStaff
            ? {
                slug: STAFF_ADMIN_LIST.slug,
                label: STAFF_ADMIN_LIST.label,
                href: `/members/${STAFF_ADMIN_LIST.pathSegment}`,
              }
            : null,
        }
      },
      employeeNav: async () => {
        if (!user) return undefined
        const access = await permissions.createAccessFor(user)
        if (!access.allows('employee.view')) return undefined

        return {
          tiers: Object.values(EMPLOYEE_TIER_BY_PATH).map((tier) => ({
            slug: tier.slug,
            label: tier.label,
            href: `/employees/${tier.pathSegment}`,
          })),
        }
      },
      accountBalance: async () => {
        if (!user) return 0
        const account = await Account.query().where('user_id', user.id).first()
        if (!account) return 0
        return walletSpendablePaise({
          balance: coerceWalletPaise(account.balance),
          lockedBalance: coerceWalletPaise(account.lockedBalance),
        })
      },
    }
  }

  async handle(ctx: HttpContext, next: () => Promise<void>) {
    await this.init(ctx)
    await next()
    this.dispose(ctx)
  }
}
