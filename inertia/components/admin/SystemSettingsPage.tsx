import type { ReactNode } from 'react'
import DashboardBreadcrumb, {
  type BreadcrumbItem,
} from '~/components/dashboard/DashboardBreadcrumb'
import { SystemSettingsSidebar } from '~/components/admin/SystemSettingsSidebar'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

type Props = {
  currentPath: string
  breadcrumb: BreadcrumbItem[]
  contentClassName?: string
  children: ReactNode
}

export function SystemSettingsPage({
  currentPath,
  breadcrumb,
  contentClassName,
  children,
}: Props) {
  return (
    <div className="dash-scroll-page">
      <div className="dash-scroll-page__top">
        <DashboardBreadcrumb items={breadcrumb} variant="subtle" />
      </div>
      <div className="dash-scroll-page__body" scroll-region="">
        <div className="profile-layout profile-layout--settings">
          <SystemSettingsSidebar currentPath={currentPath} />
          <div
            className={['profile-content', 'settings-form-grid', contentClassName]
              .filter(Boolean)
              .join(' ')}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
