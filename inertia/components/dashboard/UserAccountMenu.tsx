import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { IconLogout } from '~/components/dashboard/icons'
import ProfileAvatar from '~/components/dashboard/ProfileAvatar'
import { Form, Link } from '@inertiajs/react'

type User = {
  fullName: string | null
  email: string
  initials?: string
  roleName?: string | null
  profilePicture?: string | null
}

function IconUser(props: { className?: string }) {
  return (
    <svg
      className={props.className}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <path
        d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
        fill="currentColor"
      />
    </svg>
  )
}

export default function UserAccountMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [open, close])

  const displayName = user.fullName ?? user.email.split('@')[0]
  const initials = user.initials ?? displayName.slice(0, 2).toUpperCase()

  return (
    <div className="dashboard-user-menu" ref={rootRef}>
      <button
        type="button"
        className="dashboard-user-menu__trigger"
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={menuId}
        aria-label={`Account menu for ${displayName}`}
        onClick={() => setOpen((value) => !value)}
      >
        <ProfileAvatar src={user.profilePicture} initials={initials} size="sm" />
      </button>
      {open ? (
        <div className="dashboard-user-menu__panel" id={menuId} role="menu">
          <div className="dashboard-user-menu__header">
            <ProfileAvatar src={user.profilePicture} initials={initials} size="md" />
            <div className="dashboard-user-menu__info">
              <div className="dashboard-user-menu__name">{displayName}</div>
              {user.roleName ? <div className="dashboard-user-menu__role">{user.roleName}</div> : null}
              <div className="dashboard-user-menu__email">{user.email}</div>
            </div>
          </div>
          <div className="dashboard-user-menu__divider" />
          <nav className="dashboard-user-menu__nav">
            <Link
              href="/dashboard/profile"
              className="dashboard-user-menu__item"
              role="menuitem"
              onClick={() => close()}
            >
              <IconUser className="dashboard-user-menu__item-icon" />
              My Profile
            </Link>
          </nav>
          <div className="dashboard-user-menu__divider" />
          <Form action="/logout" method="post" className="dashboard-user-menu__logout-form">
            <button
              type="submit"
              className="dashboard-user-menu__item dashboard-user-menu__item--danger"
              role="menuitem"
            >
              <IconLogout className="dashboard-user-menu__item-icon" />
              Log out
            </button>
          </Form>
        </div>
      ) : null}
    </div>
  )
}
