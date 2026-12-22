import { AdminListPage } from '~/components/admin/AdminListPage'
import { Pagination } from '~/components/ui/Pagination'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

type MemberRow = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
}

type EventRow = {
  id: number
  action: string
  actionLabel: string
  reason: string
  createdAt: string | null
  actor: { id: number; email: string; fullName: string | null } | null
}

export default function AccountStatusHistoryIndex({
  q,
  searchResults,
  selectedMember,
  events,
  filters,
}: {
  q: string
  searchResults: MemberRow[]
  selectedMember: MemberRow | null
  events: {
    data: EventRow[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
  filters: { memberId: number | null; action: string | null }
}) {
  return (
    <>
      <Head title="Account status history" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Account status history' }]}
        title="Account status history"
        count={selectedMember ? events.meta.total : undefined}
        stickySlot={
          <Form action="/audit/account-status-history" method="get" className="profile-form">
            <input className="profile-form__input" name="q" defaultValue={q} placeholder="Search member" />
            <button type="submit" className="dash-btn dash-btn--secondary">
              Search
            </button>
          </Form>
        }
        footer={
          selectedMember ? (
            <Pagination
              meta={events.meta}
              baseUrl="/audit/account-status-history"
              params={{ memberId: selectedMember.id, action: filters.action, q }}
            />
          ) : null
        }
      >
        {searchResults.map((member) => (
          <p key={member.id}>
            <Link href={`/audit/account-status-history?memberId=${member.id}`}>
              {member.fullName ?? member.email}
            </Link>
          </p>
        ))}
        {selectedMember ? (
          <div className="profile-card">
            <h2 className="profile-card__title">{selectedMember.fullName ?? selectedMember.email}</h2>
            {events.data.length === 0 ? <p>No status changes yet.</p> : null}
            {events.data.map((event) => (
              <p key={event.id}>
                {event.actionLabel} · {event.reason} · {event.actor?.fullName ?? event.actor?.email ?? 'System'}
              </p>
            ))}
          </div>
        ) : (
          <p className="travel-note">Search for a member to open the timeline.</p>
        )}
      </AdminListPage>
    </>
  )
}
