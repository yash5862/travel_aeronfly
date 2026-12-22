import './css/main.css'
import './css/app.css'
import './css/dashboard.css'
import './css/dashboard_ui.css'
import './css/form_controls.css'
import './css/profile.css'
import { type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { createInertiaApp } from '@inertiajs/react'
import { resolvePageComponent } from '@adonisjs/inertia/helpers'
import DashboardLayout from '~/layouts/dashboard'
import AuthLayout from '~/layouts/auth'

const appName = 'Latrix Travel'

function usesDashboardLayout(name: string) {
  return (
    name.startsWith('dashboard/') ||
    name.startsWith('members/') ||
    name.startsWith('employees/') ||
    name.startsWith('audit/') ||
    name.startsWith('account/') ||
    name.startsWith('bookings/') ||
    name.startsWith('flights/') ||
    name.startsWith('hotels/') ||
    name.startsWith('buses/') ||
    name.startsWith('transfers/') ||
    name.startsWith('insurance/') ||
    name.startsWith('travel/') ||
    name.startsWith('wallet/') ||
    name.startsWith('reports/') ||
    name.startsWith('admin/')
  )
}

createInertiaApp({
  title: (title) => (title ? `${title} - ${appName}` : appName),
  resolve: (name) => {
    const layoutWrap = usesDashboardLayout(name)
      ? (page: ReactElement) => <DashboardLayout>{page}</DashboardLayout>
      : (page: ReactElement) => <AuthLayout>{page}</AuthLayout>

    return resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx'), layoutWrap)
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />)
  },
})
