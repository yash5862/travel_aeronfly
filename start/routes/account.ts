import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const AccountController = () => import('#controllers/account/account_controller')

router
  .group(() => {
    router
      .get('/', [AccountController, 'index'])
      .use(middleware.authorize('account.view'))
      .as('account.index')
    router
      .get('/export', [AccountController, 'export'])
      .use(middleware.authorize('account.exportLedger'))
      .as('account.export')
    router
      .get('/recent.json', [AccountController, 'recent'])
      .use(middleware.authorize('account.view'))
      .as('account.recent')
    router
      .post('/load', [AccountController, 'load'])
      .use(middleware.authorize('account.load'))
      .as('account.load.store')
    router
      .post('/transfer', [AccountController, 'transfer'])
      .use(middleware.authorize('account.transfer'))
      .as('account.transfer.store')
    router
      .post('/revert', [AccountController, 'revert'])
      .use(middleware.authorize('account.revert'))
      .as('account.revert.store')
    router
      .post('/lock', [AccountController, 'lock'])
      .use(middleware.authorize('account.lock'))
      .as('account.lock.store')
    router
      .post('/unlock', [AccountController, 'unlock'])
      .use(middleware.authorize('account.unlock'))
      .as('account.unlock.store')
    router
      .post('/favorite', [AccountController, 'toggleFavorite'])
      .use(middleware.authorize('account.favoriteManage'))
      .as('account.favorite.toggle')
    router
      .delete('/favorites', [AccountController, 'clearFavorites'])
      .use(middleware.authorize('account.favoriteManage'))
      .as('account.favorite.clear')
  })
  .prefix('/account')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])

router
  .group(() => {
    router.get('/', ({ response }) => response.redirect('/account'))
    router.get('/recent.json', ({ response }) => response.redirect('/account/recent.json'))
  })
  .prefix('/wallet')
  .use([middleware.auth(), middleware.ensureOnboarding()])
