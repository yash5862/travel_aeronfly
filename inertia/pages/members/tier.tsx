import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { formatRupeeFromPaise } from '~/lib/money'
import { MembersActionSurface } from '~/components/members/MembersActionSurface'
import { Pagination } from '~/components/ui/Pagination'
import '~/css/members.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

type MemberRow = {
  id: number
  fullName: string | null
  email: string
  phone: string | null
  roleName: string | null
  status: string
  parentName: string | null
  walletBalance: number | null
  childCount: number
  isLocked: boolean
  isDeactivated: boolean
}

export default function MembersTier({
  title,
  pathSegment,
  listBasePath,
  membersReadOnly,
  actorId,
  canExport,
  canCreate,
  createHref,
  showWalletColumn,
  showDownlineSummaryAction,
  filters,
  members,
}: {
  title: string
  pathSegment: string
  listBasePath: string
  membersReadOnly: boolean
  actorId: number
  canExport: boolean
  canCreate: boolean
  createHref: string
  showWalletColumn: boolean
  showDownlineSummaryAction: boolean
  filters: { q: string; page: number }
  members: {
    data: MemberRow[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
}) {
  return (
    <>
      <Head title={title} />
      <MembersActionSurface
        actorId={actorId}
        membersReadOnly={membersReadOnly}
        showWallet={showWalletColumn}
        showDownlineSummary={showDownlineSummaryAction}
      >
        {({ renderActions }) => (
          <AdminListPage
            breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: title }]}
            title={title}
            count={members.meta.total}
            headerAction={
              <>
                {canCreate && !membersReadOnly ? (
                  <Link href={createHref} className="dash-btn dash-btn--primary">
                    Create
                  </Link>
                ) : null}
                {canExport ? (
                  <a
                    href={`${listBasePath}/${pathSegment}/export.csv`}
                    className="dash-btn dash-btn--secondary"
                  >
                    Export CSV
                  </a>
                ) : null}
              </>
            }
            stickySlot={
              <Form action={`${listBasePath}/${pathSegment}/browse`} method="post" className="profile-form">
                <input
                  className="profile-form__input"
                  name="q"
                  defaultValue={filters.q}
                  placeholder="Search name, email, or mobile"
                />
                <button type="submit" className="dash-btn dash-btn--secondary">
                  Search
                </button>
              </Form>
            }
          >
            <DataTable
              data={members.data}
              emptyMessage="No members"
              columns={[
                { key: 'fullName', header: 'Name', render: (row) => row.fullName ?? row.email },
                { key: 'email', header: 'Email' },
                { key: 'phone', header: 'Mobile' },
                { key: 'roleName', header: 'Role' },
                { key: 'parentName', header: 'Parent' },
                { key: 'status', header: 'Status' },
                ...(showWalletColumn
                  ? [
                      {
                        key: 'walletBalance',
                        header: 'Wallet',
                        align: 'right' as const,
                        render: (row: MemberRow) =>
                          row.walletBalance === null ? '—' : formatRupeeFromPaise(row.walletBalance),
                      },
                    ]
                  : []),
                ...(!membersReadOnly
                  ? [
                      {
                        key: 'actions',
                        header: 'Actions',
                        render: (row: MemberRow) => renderActions(row),
                      },
                    ]
                  : []),
              ]}
            />
            <Pagination
              meta={members.meta}
              baseUrl={`${listBasePath}/${pathSegment}`}
              params={{ q: filters.q }}
            />
          </AdminListPage>
        )}
      </MembersActionSurface>
    </>
  )
}
