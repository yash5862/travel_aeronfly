import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { Pagination } from '~/components/ui/Pagination'
import { formatRupeeFromPaise } from '~/lib/money'
import '~/css/wallet.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, Link } from '@inertiajs/react'

type Txn = {
  id: number
  type: string
  channel: string
  amountLabel: string
  description: string
  createdAt: string | null
}

export default function MemberLedger({
  member,
  account,
  canExport,
  transactions,
}: {
  member: { id: number; fullName: string | null; email: string; roleName: string | null }
  account: { balance: number; lockedBalance: number; spendable: number }
  canExport: boolean
  transactions: {
    data: Txn[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
}) {
  return (
    <>
      <Head title="Member ledger" />
      <AdminListPage
        breadcrumb={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Member Ledger', href: '/member-ledgers' },
          { label: member.fullName ?? member.email },
        ]}
        title={member.fullName ?? member.email}
        headerAction={
          canExport ? (
            <a href={`/members/${member.id}/ledger/export`} className="dash-btn dash-btn--secondary">
              Export CSV
            </a>
          ) : null
        }
      >
        <div className="profile-card">
          <p>{member.roleName}</p>
          <p>Balance {formatRupeeFromPaise(account.balance)}</p>
          <p>Spendable {formatRupeeFromPaise(account.spendable)}</p>
          <p>Locked {formatRupeeFromPaise(account.lockedBalance)}</p>
        </div>
        <DataTable
          data={transactions.data}
          emptyMessage="No ledger entries"
          columns={[
            { key: 'createdAt', header: 'When' },
            { key: 'type', header: 'Type' },
            { key: 'channel', header: 'Channel' },
            { key: 'amountLabel', header: 'Amount', align: 'right' },
            { key: 'description', header: 'Description' },
          ]}
        />
        <Pagination meta={transactions.meta} baseUrl={`/members/${member.id}/ledger`} />
        <p>
          <Link href="/member-ledgers">Back to lookup</Link>
        </p>
      </AdminListPage>
    </>
  )
}
