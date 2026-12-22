import { useEffect, useState } from 'react'
import { usePage, Form, Link } from '@inertiajs/react'
import { MembersSidebarLinks } from '~/components/members/MembersSidebarLinks'
import { EmployeesSidebarLinks } from '~/components/employees/EmployeesSidebarLinks'
import { ADMIN_NAV_ITEMS } from '~/lib/admin_nav'
import { AUDIT_MENU_VIEW_PERMISSIONS, AUDIT_NAV_ITEMS } from '~/lib/audit_nav'
import { Guard } from '~/utils/permissions'
import {
  IconAudit,
  IconChevronDown,
  IconDashboard,
  IconLedger,
  IconLogout,
  IconMembers,
  IconRbac,
  IconReports,
  IconServices,
} from '~/components/dashboard/icons'
import { isNavPathActive, isNavSectionActive, navPathname } from '~/lib/nav_pathname'

const SERVICE_MENU_PERMISSIONS = [
  'service.flight',
  'service.hotel',
  'service.bus',
  'service.transfer',
  'service.insurance',
]

const REPORT_MENU_PERMISSIONS = [
  'report.flight.view',
  'report.hotel.view',
  'report.bus.view',
  'report.transfer.view',
  'report.insurance.view',
]

const ADMIN_MENU_PERMISSIONS = ADMIN_NAV_ITEMS.map((item) => item.permission)

export default function DashboardSidebar(props: {
  currentUrl: string
  mobileOpen?: boolean
  onNavigate?: () => void
}) {
  const { currentUrl, mobileOpen = false, onNavigate } = props
  const { props: pageProps } = usePage<{
    canViewMembersMenu?: boolean
    userPermissions?: string[]
    travelServicesEnabled?: {
      flight?: boolean
      hotel?: boolean
      bus?: boolean
      transfer?: boolean
      insurance?: boolean
    }
  }>()
  const canViewMembersMenu = pageProps.canViewMembersMenu ?? false
  const travelServicesEnabled = pageProps.travelServicesEnabled ?? {
    flight: true,
    hotel: true,
    bus: true,
    transfer: true,
    insurance: true,
  }
  const pathname = navPathname(currentUrl)
  const isServices =
    isNavSectionActive(currentUrl, '/flights') ||
    isNavSectionActive(currentUrl, '/hotels') ||
    isNavSectionActive(currentUrl, '/buses') ||
    isNavSectionActive(currentUrl, '/transfers') ||
    isNavSectionActive(currentUrl, '/insurance')
  const isReports = isNavSectionActive(currentUrl, '/reports')
  const isBookings = isNavSectionActive(currentUrl, '/bookings')
  const isAccount =
    pathname === '/account' ||
    pathname.startsWith('/account/') ||
    pathname === '/member-ledgers' ||
    (pathname.startsWith('/members/') && pathname.endsWith('/ledger'))
  const isMembers = isNavSectionActive(currentUrl, '/members')
  const isEmployees = isNavSectionActive(currentUrl, '/employees')
  const isAudit = isNavSectionActive(currentUrl, '/audit')
  const isAdministration =
    isNavSectionActive(currentUrl, '/admin/roles') ||
    isNavSectionActive(currentUrl, '/admin/permissions') ||
    isNavSectionActive(currentUrl, '/admin/system-settings')
  const [servicesOpen, setServicesOpen] = useState(false)
  const [reportsOpen, setReportsOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [auditOpen, setAuditOpen] = useState(false)
  const [administrationOpen, setAdministrationOpen] = useState(false)

  useEffect(() => {
    setServicesOpen(isServices)
  }, [isServices])
  useEffect(() => {
    setReportsOpen(isReports)
  }, [isReports])
  useEffect(() => {
    setAccountOpen(isAccount)
  }, [isAccount])
  useEffect(() => {
    setAuditOpen(isAudit)
  }, [isAudit])
  useEffect(() => {
    setAdministrationOpen(isAdministration)
  }, [isAdministration])

  const isNavItemActive = (href: string) => isNavPathActive(currentUrl, href)
  const isDashboardActive = pathname === '/dashboard' || pathname === '/dashboard/'

  return (
    <aside
      id="dashboard-sidebar"
      className={`dashboard-sidebar${mobileOpen ? ' dashboard-sidebar--open' : ''}`}
      aria-label="Main navigation"
    >
      <nav className="dashboard-nav" aria-label="Primary">
        <Link
          href="/dashboard"
          className={`dashboard-nav__link${isDashboardActive ? ' dashboard-nav__link--active' : ''}`}
          aria-current={isDashboardActive ? 'page' : undefined}
          onClick={onNavigate}
        >
          <IconDashboard />
          Dashboard
        </Link>

        <Guard for={SERVICE_MENU_PERMISSIONS}>
          <details
            className="dashboard-nav__details"
            open={isServices || servicesOpen}
            onToggle={(event) => {
              if (!isServices) setServicesOpen((event.target as HTMLDetailsElement).open)
            }}
          >
            <summary
              className={`dashboard-nav__link${isServices ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconServices />
              Services
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Services">
              {travelServicesEnabled.flight !== false ? (
                <Guard for="service.flight">
                  <Link
                    href="/flights"
                    className={`dashboard-nav__sublink${isNavItemActive('/flights') ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    Flights
                  </Link>
                </Guard>
              ) : null}
              {travelServicesEnabled.hotel !== false ? (
                <Guard for="service.hotel">
                  <Link
                    href="/hotels"
                    className={`dashboard-nav__sublink${isNavItemActive('/hotels') ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    Hotels
                  </Link>
                </Guard>
              ) : null}
              {travelServicesEnabled.bus !== false ? (
                <Guard for="service.bus">
                  <Link
                    href="/buses"
                    className={`dashboard-nav__sublink${isNavItemActive('/buses') ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    Buses
                  </Link>
                </Guard>
              ) : null}
              {travelServicesEnabled.transfer !== false ? (
                <Guard for="service.transfer">
                  <Link
                    href="/transfers"
                    className={`dashboard-nav__sublink${isNavItemActive('/transfers') ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    Transfers
                  </Link>
                </Guard>
              ) : null}
              {travelServicesEnabled.insurance !== false ? (
                <Guard for="service.insurance">
                  <Link
                    href="/insurance"
                    className={`dashboard-nav__sublink${isNavItemActive('/insurance') ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    Insurance
                  </Link>
                </Guard>
              ) : null}
            </div>
          </details>
        </Guard>

        <Guard for={['service.flight', 'report.flight.view']}>
          <Link
            href="/bookings"
            className={`dashboard-nav__link${isBookings ? ' dashboard-nav__link--active' : ''}`}
            aria-current={isBookings ? 'page' : undefined}
            onClick={onNavigate}
          >
            <IconReports />
            Bookings
          </Link>
        </Guard>

        <Guard for={REPORT_MENU_PERMISSIONS}>
          <details
            className="dashboard-nav__details"
            open={isReports || reportsOpen}
            onToggle={(event) => {
              if (!isReports) setReportsOpen((event.target as HTMLDetailsElement).open)
            }}
          >
            <summary
              className={`dashboard-nav__link${isReports ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconReports />
              Reports
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Reports">
              <Guard for="report.flight.view">
                <Link
                  href="/reports/flights"
                  className={`dashboard-nav__sublink${isNavItemActive('/reports/flights') ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Flights
                </Link>
              </Guard>
              <Guard for="report.hotel.view">
                <Link
                  href="/reports/hotels"
                  className={`dashboard-nav__sublink${isNavItemActive('/reports/hotels') ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Hotels
                </Link>
              </Guard>
              <Guard for="report.bus.view">
                <Link
                  href="/reports/buses"
                  className={`dashboard-nav__sublink${isNavItemActive('/reports/buses') ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Buses
                </Link>
              </Guard>
              <Guard for="report.transfer.view">
                <Link
                  href="/reports/transfers"
                  className={`dashboard-nav__sublink${isNavItemActive('/reports/transfers') ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Transfers
                </Link>
              </Guard>
              <Guard for="report.insurance.view">
                <Link
                  href="/reports/insurance"
                  className={`dashboard-nav__sublink${isNavItemActive('/reports/insurance') ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Insurance
                </Link>
              </Guard>
            </div>
          </details>
        </Guard>

        <Guard for={['account.view', 'account.viewMemberLedger']}>
          <details
            className="dashboard-nav__details"
            open={isAccount || accountOpen}
            onToggle={(event) => {
              if (!isAccount) setAccountOpen((event.target as HTMLDetailsElement).open)
            }}
          >
            <summary
              className={`dashboard-nav__link${isAccount ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconLedger />
              Account
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Account">
              <Guard for="account.view">
                <Link
                  href="/account"
                  className={`dashboard-nav__sublink${pathname === '/account' ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  My Ledger
                </Link>
              </Guard>
              <Guard for="account.viewMemberLedger">
                <Link
                  href="/member-ledgers"
                  className={`dashboard-nav__sublink${pathname === '/member-ledgers' ? ' dashboard-nav__sublink--active' : ''}`}
                  onClick={onNavigate}
                >
                  Member Ledger
                </Link>
              </Guard>
            </div>
          </details>
        </Guard>

        <Guard for="member.view">
          {canViewMembersMenu ? (
            <details className="dashboard-nav__details" open={isMembers}>
              <summary
                className={`dashboard-nav__link${isMembers ? ' dashboard-nav__link--active-summary' : ''}`}
              >
                <IconMembers />
                Members
                <IconChevronDown className="dashboard-nav__chev" />
              </summary>
              <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Members">
                <MembersSidebarLinks currentUrl={currentUrl} onNavigate={onNavigate} />
              </div>
            </details>
          ) : null}
        </Guard>

        <Guard for="employee.view">
          <details className="dashboard-nav__details" open={isEmployees}>
            <summary
              className={`dashboard-nav__link${isEmployees ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconMembers />
              Employees
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Employees">
              <EmployeesSidebarLinks currentUrl={currentUrl} onNavigate={onNavigate} />
            </div>
          </details>
        </Guard>

        <Guard for={[...AUDIT_MENU_VIEW_PERMISSIONS]}>
          <details
            className="dashboard-nav__details"
            open={isAudit || auditOpen}
            onToggle={(event) => {
              if (!isAudit) setAuditOpen((event.target as HTMLDetailsElement).open)
            }}
          >
            <summary
              className={`dashboard-nav__link${isAudit ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconAudit />
              Audit
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div className="dashboard-nav__sub dashboard-nav__sub--stack" role="region" aria-label="Audit">
              {AUDIT_NAV_ITEMS.map((item) => (
                <Guard key={item.key} for={item.permission}>
                  <Link
                    href={item.href}
                    className={`dashboard-nav__sublink${isNavItemActive(item.href) ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    {item.label}
                  </Link>
                </Guard>
              ))}
            </div>
          </details>
        </Guard>

        <Guard for={ADMIN_MENU_PERMISSIONS}>
          <details
            className="dashboard-nav__details"
            open={isAdministration || administrationOpen}
            onToggle={(event) => {
              if (!isAdministration) {
                setAdministrationOpen((event.target as HTMLDetailsElement).open)
              }
            }}
          >
            <summary
              className={`dashboard-nav__link${isAdministration ? ' dashboard-nav__link--active-summary' : ''}`}
            >
              <IconRbac />
              Administration
              <IconChevronDown className="dashboard-nav__chev" />
            </summary>
            <div
              className="dashboard-nav__sub dashboard-nav__sub--stack"
              role="region"
              aria-label="Administration"
            >
              {ADMIN_NAV_ITEMS.map((item) => (
                <Guard key={item.key} for={item.permission}>
                  <Link
                    href={item.href}
                    className={`dashboard-nav__sublink${isNavItemActive(item.href) ? ' dashboard-nav__sublink--active' : ''}`}
                    onClick={onNavigate}
                  >
                    {item.label}
                  </Link>
                </Guard>
              ))}
            </div>
          </details>
        </Guard>

        <Form action="/logout" method="post" className="dashboard-nav__form">
          <button type="submit" className="dashboard-nav__link">
            <IconLogout />
            Logout
          </button>
        </Form>
      </nav>
    </aside>
  )
}
