import { isNavPathActive } from '~/lib/nav_pathname'
import { usePage, Link } from '@inertiajs/react'

type EmployeeNavProps = {
  tiers: Array<{ slug: string; label: string; href: string }>
}

type Props = {
  currentUrl: string
  onNavigate?: () => void
}

export function EmployeesSidebarLinks({ currentUrl, onNavigate }: Props) {
  const { props } = usePage<{ employeeNav?: EmployeeNavProps }>()
  const nav = props.employeeNav

  if (!nav) return null

  return (
    <>
      {nav.tiers.map((tier) => (
        <Link
          key={tier.slug}
          href={tier.href}
          className={`dashboard-nav__sublink${isNavPathActive(currentUrl, tier.href) ? ' dashboard-nav__sublink--active' : ''}`}
          onClick={onNavigate}
        >
          {tier.label}
        </Link>
      ))}
    </>
  )
}
