import { Link } from '@inertiajs/react'

type Section = 'details' | 'parent' | 'role' | 'password' | '2fa' | 'tpin'

type NavItem = {
  section: Section
  label: string
  icon: string
  href: string
}

export function MemberEditSidebar({
  memberId,
  activeSection,
  canChangeParent,
  canChangeRole,
  canResetPassword,
  canReset2fa,
  canResetTpin,
}: {
  memberId: number
  activeSection: Section
  canChangeParent: boolean
  canChangeRole: boolean
  canResetPassword: boolean
  canReset2fa: boolean
  canResetTpin: boolean
}) {
  const base = `/members/${memberId}/edit`
  const navItems: NavItem[] = [
    { section: 'details', label: 'Profile', icon: '👤', href: base },
    ...(canChangeParent
      ? [{ section: 'parent' as const, label: 'Change parent', icon: '🔗', href: `${base}/parent` }]
      : []),
    ...(canChangeRole
      ? [{ section: 'role' as const, label: 'Change role', icon: '🪪', href: `${base}/role` }]
      : []),
    ...(canResetPassword
      ? [{ section: 'password' as const, label: 'Password', icon: '🔒', href: `${base}/password` }]
      : []),
    ...(canReset2fa
      ? [{ section: '2fa' as const, label: '2FA', icon: '🛡️', href: `${base}/2fa` }]
      : []),
    ...(canResetTpin
      ? [{ section: 'tpin' as const, label: 'TPIN', icon: '🔑', href: `${base}/tpin` }]
      : []),
  ]

  return (
    <nav className="profile-sidebar" aria-label="Member account">
      {navItems.map((item) => (
        <Link
          key={item.section}
          href={item.href}
          className={`profile-sidebar__item${activeSection === item.section ? ' profile-sidebar__item--active' : ''}`}
        >
          <span className="profile-sidebar__icon">{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
