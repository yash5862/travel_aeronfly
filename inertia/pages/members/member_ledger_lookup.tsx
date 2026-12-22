import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Form, Link } from '@inertiajs/react'

type MemberRow = {
  id: number
  fullName: string | null
  email: string
  roleName: string | null
}

export default function MemberLedgerLookup({
  q,
  members,
}: {
  q: string
  members: MemberRow[]
}) {
  return (
    <>
      <Head title="Member Ledger" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'Member Ledger' }]}
        title="Member Ledger"
        stickySlot={
          <Form action="/member-ledgers" method="get" className="profile-form">
            <input className="profile-form__input" name="q" defaultValue={q} placeholder="Search member" />
            <button type="submit" className="dash-btn dash-btn--secondary">
              Search
            </button>
          </Form>
        }
      >
        <DataTable
          data={members}
          emptyMessage="Search for a member to open a ledger"
          columns={[
            { key: 'fullName', header: 'Name', render: (row) => row.fullName ?? row.email },
            { key: 'email', header: 'Email' },
            { key: 'roleName', header: 'Role' },
            {
              key: 'id',
              header: '',
              render: (row) => <Link href={`/members/${row.id}/ledger`}>Open ledger</Link>,
            },
          ]}
        />
      </AdminListPage>
    </>
  )
}
