import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const ActivityLogsController = () => import('#controllers/audit/activity_logs_controller')
const AccountStatusHistoryController = () =>
  import('#controllers/audit/account_status_history_controller')
const FlightApiLogsController = () => import('#controllers/audit/flight_api_logs_controller')

router
  .group(() => {
    router
      .get('/activity-logs', [ActivityLogsController, 'index'])
      .use(middleware.authorize('audit:activityLog.view'))
      .as('audit.activityLogs.index')
    router
      .get('/account-status-history', [AccountStatusHistoryController, 'index'])
      .use(middleware.authorize('audit:accountStatus.view'))
      .as('audit.accountStatusHistory.index')
    router
      .get('/flight-api-logs', [FlightApiLogsController, 'index'])
      .use(middleware.authorize('audit:flightApiLog.view'))
      .as('audit.flightApiLogs.index')
  })
  .prefix('/audit')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])

router
  .get('/admin/flight-api-logs', ({ response }) => response.redirect('/audit/flight-api-logs'))
  .use([middleware.auth(), middleware.ensureOnboarding()])
  .as('admin.flightApiLogs')
