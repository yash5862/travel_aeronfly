import { isNavPathActive } from '~/lib/nav_pathname'
import { usePage, Link } from '@inertiajs/react'

type MemberNavProps = {
  tree: { label: string; href: string }
  tiers: Array<{ slug: string; label: string; href: string }>
  admins?: { slug: string; label: string; href: string } | null
}

type Props = {
  currentUrl: string
  onNavigate?: () => void
}

export function MembersSidebarLinks({ currentUrl, onNavigate }: Props) {
  const { props } = usePage<{ memberNav?: MemberNavProps }>()
  const nav = props.memberNav

  if (!nav) return null

  return (
    <>
      {nav.admins ? (
        <Link
          href={nav.admins.href}
          className={`dashboard-nav__sublink${isNavPathActive(currentUrl, nav.admins.href) ? ' dashboard-nav__sublink--active' : ''}`}
          onClick={onNavigate}
        >
          {nav.admins.label}
        </Link>
      ) : null}
      <Link
        href={nav.tree.href}
        className={`dashboard-nav__sublink${isNavPathActive(currentUrl, nav.tree.href) ? ' dashboard-nav__sublink--active' : ''}`}
        onClick={onNavigate}
      >
        {nav.tree.label}
      </Link>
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
