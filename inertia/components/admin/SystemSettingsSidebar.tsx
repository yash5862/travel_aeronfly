import { Link } from '@inertiajs/react'
import { isNavPathExactActive } from '~/lib/nav_pathname'

const navItems = [
  { label: 'General', href: '/admin/system-settings', icon: '⚙️' },
  { label: 'AeronFly', href: '/admin/system-settings/aeronfly', icon: '🔑' },
  { label: 'Travel services', href: '/admin/system-settings/travel-services', icon: '🛫' },
  { label: 'Launch readiness', href: '/admin/system-settings/launch-readiness', icon: '✅' },
]

export function SystemSettingsSidebar({ currentPath }: { currentPath: string }) {
  return (
    <nav className="profile-sidebar" aria-label="System settings">
      {navItems.map((item) => {
        const active = isNavPathExactActive(currentPath, item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`profile-sidebar__item${active ? ' profile-sidebar__item--active' : ''}`}
          >
            <span className="profile-sidebar__icon">{item.icon}</span>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
