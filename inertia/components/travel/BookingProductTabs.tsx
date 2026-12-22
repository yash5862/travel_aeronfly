import { Link, usePage } from '@inertiajs/react'

const TABS = [
  { href: '/flights', label: 'Flights', permission: 'service.flight' },
  { href: '/hotels', label: 'Hotels', permission: 'service.hotel' },
  { href: '/buses', label: 'Buses', permission: 'service.bus' },
] as const

export default function BookingProductTabs() {
  const { url, props } = usePage<{ userPermissions?: string[] }>()
  const granted = props.userPermissions ?? []
  const path = url.split('?')[0]

  return (
    <div className="booking-tabs" role="tablist" aria-label="Travel products">
      {TABS.filter((tab) => granted.includes(tab.permission)).map((tab) => {
        const active = path === tab.href || path.startsWith(`${tab.href}/`)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={active}
            className={`booking-tabs__tab${active ? ' is-active' : ''}`}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
