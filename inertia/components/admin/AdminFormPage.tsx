import type { ReactNode } from 'react'
import DashboardBreadcrumb, {
  type BreadcrumbItem,
} from '~/components/dashboard/DashboardBreadcrumb'
import '~/css/profile.css'

type AdminFormPageProps = {
  breadcrumb: BreadcrumbItem[]
  children: ReactNode
  maxWidth?: number | null
  className?: string
  headerAction?: ReactNode
}

/** Form shell matching profile pages (compact card, subtle breadcrumb). */
export function AdminFormPage({
  breadcrumb,
  children,
  maxWidth = 800,
  className = '',
  headerAction,
}: AdminFormPageProps) {
  return (
    <>
      <div className={headerAction ? 'admin-form-page__header' : undefined}>
        <DashboardBreadcrumb items={breadcrumb} variant="subtle" />
        {headerAction ? <div className="admin-form-page__header-action">{headerAction}</div> : null}
      </div>
      <div
        className={`admin-form-page${className ? ` ${className}` : ''}`}
        style={maxWidth != null ? { maxWidth } : undefined}
      >
        {children}
      </div>
    </>
  )
}
