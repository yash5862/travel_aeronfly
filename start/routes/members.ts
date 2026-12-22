import { middleware } from '#start/kernel'
import { memberIdRouteMatcher } from '#helpers/members/member_route'
import { memberTierPathRouteMatcher } from '#constants/members/member_tiers'
import router from '@adonisjs/core/services/router'

const MembersController = () => import('#controllers/members/members_controller')

router
  .group(() => {
    router
      .get('/', [MembersController, 'index'])
      .use(middleware.authorize('member.view'))
      .as('members.index')
    router
      .get('/tree', [MembersController, 'tree'])
      .use(middleware.authorize('member.view'))
      .as('members.tree')
    router
      .get('/admins', [MembersController, 'admins'])
      .use(middleware.authorize('member.view'))
      .as('members.admins')
    router
      .post('/admins/browse', [MembersController, 'admins'])
      .use(middleware.authorize('member.view'))
      .as('members.admins.browse')
    router
      .get('/admins/export.csv', [MembersController, 'exportAdmins'])
      .use(middleware.authorize('member.export'))
      .as('members.admins.export')
    router
      .get('/create', [MembersController, 'create'])
      .use(middleware.authorize(['member.create', 'member.createAdmin', 'employee.create']))
      .as('members.create')
    router
      .get('/:tierPath/export.csv', [MembersController, 'exportTier'])
      .where('tierPath', memberTierPathRouteMatcher)
      .use(middleware.authorize('member.export'))
      .as('members.tier.export')
    router
      .get('/:tierPath', [MembersController, 'tier'])
      .where('tierPath', memberTierPathRouteMatcher)
      .use(middleware.authorize('member.view'))
      .as('members.tier')
    router
      .post('/:tierPath/browse', [MembersController, 'tier'])
      .where('tierPath', memberTierPathRouteMatcher)
      .use(middleware.authorize('member.view'))
      .as('members.tier.browse')
    router
      .post('/store.json', [MembersController, 'store'])
      .use(middleware.authorize(['member.create', 'member.createAdmin', 'employee.create']))
      .as('members.store')
    router
      .post('/validate.json', [MembersController, 'validateCreate'])
      .use(middleware.authorize(['member.create', 'member.createAdmin', 'employee.create']))
      .as('members.validateCreate')
    router
      .get('/search.json', [MembersController, 'search'])
      .use(middleware.authorize('member.view'))
      .as('members.search')
    router
      .get('/:id/wallet.json', [MembersController, 'wallet'])
      .where('id', router.matchers.number())
      .use(middleware.authorize(['account.downlineView', 'account.viewMemberBalance']))
      .as('members.wallet')
    router
      .get('/:id/downline-summary.json', [MembersController, 'downlineSummary'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('account.viewMemberDownlineSummary'))
      .as('members.downline_summary')
    router
      .get('/:id/edit.json', [MembersController, 'editJson'])
      .where('id', memberIdRouteMatcher)
      .use(
        middleware.authorize([
          'member.view',
          'member.update',
          'member.reset2fa',
          'member.resetTpin',
        ])
      )
      .as('members.edit.json')
    router
      .get('/:id/edit/password', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.edit.password')
    router
      .get('/:id/edit/2fa', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.edit.two_factor')
    router
      .get('/:id/edit/tpin', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.edit.tpin')
    router
      .get('/:id/parent', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.parent')
    router
      .get('/:id/edit/parent', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.edit.parent')
    router
      .get('/:id/role', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.changeRole'))
      .as('members.role')
    router
      .get('/:id/edit/role', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.changeRole'))
      .as('members.edit.role')
    router
      .get('/:id/parent-candidates.json', [MembersController, 'parentCandidates'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.parentCandidates')
    router
      .put('/:id/parent', [MembersController, 'updateParent'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.updateParent')
    router
      .put('/:id/role', [MembersController, 'changeRole'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.changeRole'))
      .as('members.changeRole')
    router
      .get('/:id/edit', [MembersController, 'edit'])
      .where('id', memberIdRouteMatcher)
      .use(
        middleware.authorize([
          'member.view',
          'member.update',
          'member.reset2fa',
          'member.resetTpin',
        ])
      )
      .as('members.edit')
    router
      .put('/:id/profile', [MembersController, 'updateProfile'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.updateProfile')
    router
      .post('/:id/reset-password', [MembersController, 'resetPassword'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.resetPassword')
    router
      .post('/:id/profile-picture', [MembersController, 'updatePicture'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.update'))
      .as('members.updatePicture')
    router
      .post('/:id/reset-2fa', [MembersController, 'resetTwoFactor'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.reset2fa'))
      .as('members.reset2fa')
    router
      .post('/:id/reset-tpin', [MembersController, 'resetTpin'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.resetTpin'))
      .as('members.resetTpin')
    router
      .post('/:id/deactivate', [MembersController, 'deactivate'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.deactivate'))
      .as('members.deactivate')
    router
      .post('/:id/reactivate', [MembersController, 'reactivate'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.deactivate'))
      .as('members.reactivate')
    router
      .post('/:id/lock', [MembersController, 'lock'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.lock'))
      .as('members.lock')
    router
      .post('/:id/unlock', [MembersController, 'unlock'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.unlock'))
      .as('members.unlock')
    router
      .post('/:id/resend-invite', [MembersController, 'resendInvite'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('member.resendInvite'))
      .as('members.resendInvite')
  })
  .prefix('/members')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])
