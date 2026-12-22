import { type ReactNode, useEffect, useState } from 'react'
import { usePage } from '@inertiajs/react'
import DashboardSidebar from '~/components/dashboard/DashboardSidebar'
import DashboardTopBar from '~/components/dashboard/DashboardTopBar'
import '~/css/dashboard.css'
import '~/css/profile.css'

type Shared = {
  user?: {
    fullName: string | null
    email: string
    initials?: string
    roleName?: string | null
    profilePicture?: string | null
  } | null
  flash?: { error?: string; success?: string }
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { url, props } = usePage<Shared>()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
  }, [url])

  useEffect(() => {
    if (!sidebarOpen) {
      return
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [sidebarOpen])

  const user = props.user
  if (!user) {
    return (
      <div className="dashboard-root" style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Your session ended. Please sign in again to continue.</p>
        <p>
          <a href="/login">Go to sign in</a>
        </p>
      </div>
    )
  }

  return (
    <div className="dashboard-root">
      <DashboardTopBar
        brand="Latrix Travel"
        user={user}
        menuOpen={sidebarOpen}
        onMenuToggle={() => setSidebarOpen((open) => !open)}
      />
      <div className="dashboard-shell">
        <button
          type="button"
          className={`dashboard-sidebar-backdrop${sidebarOpen ? ' dashboard-sidebar-backdrop--visible' : ''}`}
          aria-label="Close menu"
          tabIndex={sidebarOpen ? 0 : -1}
          onClick={() => setSidebarOpen(false)}
        />
        <DashboardSidebar
          currentUrl={url}
          mobileOpen={sidebarOpen}
          onNavigate={() => setSidebarOpen(false)}
        />
        <div className="dashboard-main">
          <div className="dashboard-content" scroll-region="">
            {props.flash?.error ? <p className="travel-note">{props.flash.error}</p> : null}
            {props.flash?.success ? <p className="travel-note">{props.flash.success}</p> : null}
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
