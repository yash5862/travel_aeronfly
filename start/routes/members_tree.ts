import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const MembersTreeController = () => import('#controllers/members/members_tree_controller')

router
  .group(() => {
    router
      .get('/scope.json', [MembersTreeController, 'treeScope'])
      .use(middleware.authorize('member.view'))
      .as('members.tree.scope')
    router
      .get('/:id/children.json', [MembersTreeController, 'children'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('member.view'))
      .as('members.tree.children')
    router
      .get('/:id/ancestors.json', [MembersTreeController, 'ancestors'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('member.view'))
      .as('members.tree.ancestors')
  })
  .prefix('/members/tree')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])
