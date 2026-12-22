import type { ReactNode } from 'react'
import DashboardBreadcrumb, {
  type BreadcrumbItem,
} from '~/components/dashboard/DashboardBreadcrumb'
import '~/css/dashboard_ui.css'

type AdminListPageProps = {
  breadcrumb: BreadcrumbItem[]
  title: string
  count?: number
  headerAction?: ReactNode
  info?: ReactNode
  /** Toolbar / filters pinned above the scrollable body */
  stickySlot?: ReactNode
  /** Pagination or actions below the scrollable body */
  footer?: ReactNode
  className?: string
  children: ReactNode
}

/** Admin list shell — breadcrumb + header stay fixed; body scrolls (like activity logs). */
export function AdminListPage({
  breadcrumb,
  title,
  count,
  headerAction,
  info,
  stickySlot,
  footer,
  className,
  children,
}: AdminListPageProps) {
  return (
    <div className={['admin-list-page', 'dash-scroll-page', className].filter(Boolean).join(' ')}>
      <div className="dash-scroll-page__top">
        <DashboardBreadcrumb items={breadcrumb} variant="subtle" />

        <div className="admin-list-page__header">
          <h1 className="admin-list-page__title">{title}</h1>
          {count !== undefined ? (
            <span className="admin-list-page__count">{count} records</span>
          ) : null}
          {headerAction ? <div className="admin-list-page__actions">{headerAction}</div> : null}
        </div>

        {info}
        {stickySlot}
      </div>

      <div className="admin-list-page__body dash-scroll-page__body">{children}</div>

      {footer ? <div className="dash-scroll-page__footer">{footer}</div> : null}
    </div>
  )
}
