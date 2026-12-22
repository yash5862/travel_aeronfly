import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const AdminRolesController = () => import('#controllers/admin/roles_controller')
const UserPermissionsController = () => import('#controllers/admin/user_permissions_controller')
const SystemSettingsController = () => import('#controllers/admin/system_settings_controller')

router
  .group(() => {
    router
      .get('/roles', [AdminRolesController, 'index'])
      .use(middleware.authorize('admin:role.view'))
      .as('admin.roles.index')
    router
      .get('/roles/:id/edit', [AdminRolesController, 'edit'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('admin:role.update'))
      .as('admin.roles.edit')
    router
      .put('/roles/:id', [AdminRolesController, 'update'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('admin:role.update'))
      .as('admin.roles.update')
    router
      .get('/permissions', [AdminRolesController, 'permissionCatalog'])
      .use(middleware.authorize('admin:permission.view'))
      .as('admin.permissions.index')
    router
      .get('/members/:id/permissions', [UserPermissionsController, 'show'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('admin:permission.view'))
      .as('admin.members.permissions.show')
    router
      .put('/members/:id/permissions', [UserPermissionsController, 'update'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('admin:permission.update'))
      .as('admin.members.permissions.update')
    router
      .delete('/members/:id/permissions', [UserPermissionsController, 'restore'])
      .where('id', router.matchers.number())
      .use(middleware.authorize('admin:permission.update'))
      .as('admin.members.permissions.restore')
    router
      .get('/system-settings', [SystemSettingsController, 'edit'])
      .use(middleware.authorize('admin:systemSettings.view'))
      .as('admin.systemSettings.edit')
    router
      .get('/system-settings/launch-readiness', [SystemSettingsController, 'launchReadiness'])
      .use(middleware.authorize('admin:systemSettings.view'))
      .as('admin.systemSettings.launchReadiness')
    router
      .put('/system-settings', [SystemSettingsController, 'update'])
      .use(middleware.authorize('admin:systemSettings.update'))
      .as('admin.systemSettings.update')
    router
      .get('/system-settings/aeronfly', [SystemSettingsController, 'aeronfly'])
      .use(middleware.authorize('admin:systemSettings.view'))
      .as('admin.systemSettings.aeronfly')
    router
      .put('/system-settings/aeronfly', [SystemSettingsController, 'updateAeronfly'])
      .use(middleware.authorize('admin:systemSettings.update'))
      .as('admin.systemSettings.aeronfly.update')
    router
      .put('/system-settings/aeronfly/relay', [SystemSettingsController, 'updateAeronflyRelay'])
      .use(middleware.authorize('admin:systemSettings.update'))
      .as('admin.systemSettings.aeronfly.relay.update')
    router
      .get('/system-settings/travel-services', [SystemSettingsController, 'travelServices'])
      .use(middleware.authorize('admin:systemSettings.view'))
      .as('admin.systemSettings.travelServices')
    router
      .put('/system-settings/travel-services/:service', [
        SystemSettingsController,
        'updateTravelService',
      ])
      .where('service', /^(flight|hotel|bus|transfer|insurance)$/)
      .use(middleware.authorize('admin:systemSettings.update'))
      .as('admin.systemSettings.travelServices.update')
    router.get('/settings', ({ response }) => response.redirect('/admin/system-settings'))
    router.get('/wallet-load', ({ response }) => response.redirect('/account'))
    router.post('/wallet-load', ({ response }) => response.redirect('/account'))
  })
  .prefix('/admin')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])
