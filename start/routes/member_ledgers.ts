import { middleware } from '#start/kernel'
import { memberIdRouteMatcher } from '#helpers/members/member_route'
import router from '@adonisjs/core/services/router'

const MemberAccountLedgersController = () =>
  import('#controllers/members/member_account_ledgers_controller')

router
  .group(() => {
    router
      .get('/member-ledgers', [MemberAccountLedgersController, 'index'])
      .use(middleware.authorize('account.viewMemberLedger'))
      .as('memberAccountLedgers.index')
    router
      .get('/members/:id/ledger', [MemberAccountLedgersController, 'show'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('account.viewMemberLedger'))
      .as('members.ledger')
    router
      .get('/members/:id/ledger/export', [MemberAccountLedgersController, 'export'])
      .where('id', memberIdRouteMatcher)
      .use(middleware.authorize('account.exportMemberLedger'))
      .as('members.ledger.export')
  })
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])
