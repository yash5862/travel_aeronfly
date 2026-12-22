import { isNavPathExactActive } from '~/lib/nav_pathname'
import { Link } from '@inertiajs/react'

const navItems = [
  { label: 'Profile Details', href: '/dashboard/profile', icon: '👤' },
  { label: 'Change Password', href: '/dashboard/profile/password', icon: '🔒' },
  { label: '2FA Setup', href: '/dashboard/profile/2fa', icon: '🛡️' },
  { label: 'Transaction PIN', href: '/dashboard/profile/tpin', icon: '🔑' },
  { label: 'Active Sessions', href: '/dashboard/profile/sessions', icon: '💻' },
]

export default function ProfileSidebar({ currentPath }: { currentPath: string }) {
  return (
    <nav className="profile-sidebar" aria-label="Profile settings">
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
