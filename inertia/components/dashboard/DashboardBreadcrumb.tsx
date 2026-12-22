import { Link } from '@inertiajs/react'

export type BreadcrumbItem = {
  label: string
  href?: string
}

interface DashboardBreadcrumbProps {
  items: BreadcrumbItem[]
  /** `default` sticky bar; `subtle` inline trail for content pages */
  variant?: 'default' | 'subtle'
}

function IconHome() {
  return (
    <svg
      className="dashboard-breadcrumb__home-icon"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" fill="currentColor" />
    </svg>
  )
}

function ChevronSep() {
  return (
    <span className="dashboard-breadcrumb__chevron" aria-hidden>
      /
    </span>
  )
}

export default function DashboardBreadcrumb({
  items,
  variant = 'default',
}: DashboardBreadcrumbProps) {
  return (
    <nav
      className={`dashboard-breadcrumb${variant === 'subtle' ? ' dashboard-breadcrumb--subtle' : ''}`}
      aria-label="Breadcrumb"
    >
      <ol className="dashboard-breadcrumb__list">
        {items.map((item, i) => {
          const isFirst = i === 0
          const isLast = i === items.length - 1

          return (
            <li key={i} className="dashboard-breadcrumb__item">
              {i > 0 && <ChevronSep />}

              {item.href && !isLast ? (
                <Link href={item.href} className="dashboard-breadcrumb__link">
                  {isFirst && <IconHome />}
                  {item.label}
                </Link>
              ) : isLast ? (
                <span className="dashboard-breadcrumb__current" aria-current="page">
                  {isFirst && <IconHome />}
                  {item.label}
                </span>
              ) : (
                <span className="dashboard-breadcrumb__text">
                  {isFirst && <IconHome />}
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
