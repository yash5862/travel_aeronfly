import { middleware } from '#start/kernel'
import { employeeTierPathRouteMatcher } from '#constants/members/employee_tiers'
import router from '@adonisjs/core/services/router'

const EmployeesController = () => import('#controllers/employees/employees_controller')

router
  .group(() => {
    router
      .get('/create', [EmployeesController, 'create'])
      .use(middleware.authorize('employee.create'))
      .as('employees.create')
    router
      .get('/:tierPath/export.csv', [EmployeesController, 'exportTier'])
      .where('tierPath', employeeTierPathRouteMatcher)
      .use(middleware.authorize('employee.export'))
      .as('employees.tier.export')
    router
      .get('/:tierPath', [EmployeesController, 'tier'])
      .where('tierPath', employeeTierPathRouteMatcher)
      .use(middleware.authorize('employee.view'))
      .as('employees.tier')
    router
      .post('/:tierPath/browse', [EmployeesController, 'tier'])
      .where('tierPath', employeeTierPathRouteMatcher)
      .use(middleware.authorize('employee.view'))
      .as('employees.tier.browse')
  })
  .prefix('/employees')
  .use([middleware.auth(), middleware.ensureOnboarding(), middleware.logActivity()])
