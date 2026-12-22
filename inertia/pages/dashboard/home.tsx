import { AdminListPage } from '~/components/admin/AdminListPage'
import DashboardTravelServicesOverview, {
  type TravelServicesOverviewProps,
} from '~/components/dashboard/DashboardTravelServicesOverview'
import '~/css/profile.css'
import '~/css/dashboard.css'
import '~/css/dashboard_ui.css'
import { Head } from '@inertiajs/react'

export default function DashboardHome({
  bookingsToday,
  awaitingTicket,
  walletDebitsLabel,
  walletBalanceLabel,
  travelServicesOverview = null,
}: {
  bookingsToday: number
  awaitingTicket: number
  walletDebitsLabel: string
  walletBalanceLabel: string
  travelServicesOverview?: TravelServicesOverviewProps | null
}) {
  return (
    <>
      <Head title="Dashboard" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Dashboard' }]}
        title="Dashboard"
        info={
          <p className="travel-page-subtitle">Flight booking operations for retailers and staff.</p>
        }
      >
        <div className="profile-card">
          <div className="travel-stat-grid">
            <div className="travel-stat">
              <div className="travel-stat__label">Bookings today</div>
              <div className="travel-stat__value">{bookingsToday}</div>
            </div>
            <div className="travel-stat">
              <div className="travel-stat__label">Awaiting ticket</div>
              <div className="travel-stat__value">{awaitingTicket}</div>
            </div>
            <div className="travel-stat">
              <div className="travel-stat__label">Wallet balance</div>
              <div className="travel-stat__value">{walletBalanceLabel}</div>
            </div>
            <div className="travel-stat">
              <div className="travel-stat__label">Wallet debits</div>
              <div className="travel-stat__value">{walletDebitsLabel}</div>
            </div>
          </div>
          <p className="travel-note">
            Checkout debits the wallet before ticket. A timeout stays awaiting until reconcile.
          </p>
        </div>
        {travelServicesOverview ? (
          <DashboardTravelServicesOverview overview={travelServicesOverview} />
        ) : null}
      </AdminListPage>
    </>
  )
}
