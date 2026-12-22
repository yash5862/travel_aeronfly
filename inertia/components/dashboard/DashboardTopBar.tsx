import UserAccountMenu from '~/components/dashboard/UserAccountMenu'
import DashboardThemeToggle from '~/components/dashboard/DashboardThemeToggle'
import WalletPopup from '~/components/dashboard/WalletPopup'
import { Guard } from '~/utils/permissions'
import { IconClose, IconMenu } from '~/components/dashboard/icons'

type User = {
  fullName: string | null
  email: string
  initials?: string
  roleName?: string | null
  profilePicture?: string | null
}

export default function DashboardTopBar(props: {
  brand: string
  user: User
  menuOpen?: boolean
  onMenuToggle?: () => void
}) {
  const { brand, user, menuOpen = false, onMenuToggle } = props

  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar__start">
        <button
          type="button"
          className="dashboard-topbar__menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="dashboard-sidebar"
          onClick={onMenuToggle}
        >
          {menuOpen ? <IconClose /> : <IconMenu />}
        </button>
        <div className="dashboard-topbar__brand">
          <span className="travel-brand">{brand}</span>
        </div>
      </div>
      <div className="dashboard-topbar__right">
        <Guard for="account.view">
          <div className="dashboard-topbar__balances" aria-label="Balances">
            <WalletPopup />
          </div>
        </Guard>
        <div className="dashboard-topbar__actions">
          <DashboardThemeToggle />
          <div className="dashboard-topbar__user">
            <UserAccountMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  )
}
