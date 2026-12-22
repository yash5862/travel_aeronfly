import { FormEvent, useState } from 'react'
import { AdminListPage } from '~/components/admin/AdminListPage'
import { DataTable } from '~/components/ui/DataTable'
import { FormCard, FormStack, DashboardButton } from '~/components/forms'
import { PinInput } from '~/components/forms'
import { RupeeAmountInput } from '~/components/ui/RupeeAmountInput'
import { formatRupeeFromPaise } from '~/lib/money'
import { Guard } from '~/utils/permissions'
import { csrfToken } from '~/lib/csrf'
import { createIdempotencyKey } from '~/lib/idempotency'
import LoadBalanceModal from '~/components/wallet/LoadBalanceModal'
import { Pagination } from '~/components/ui/Pagination'
import { MemberPicker, type PickedMember } from '~/components/members/MemberPicker'
import '~/css/wallet.css'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { Head, router, Form, Link } from '@inertiajs/react'

type AccountView = {
  balance: number
  lockedBalance: number
  spendable: number
}

type Txn = {
  id: number
  type: string
  channel: string
  amount: number
  amountLabel: string
  description: string
  createdAt: string | null
}

async function postAccountAction(url: string, body: Record<string, unknown>) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-XSRF-TOKEN': csrfToken(),
    },
    body: JSON.stringify(body),
  })
  const payload = (await response.json().catch(() => ({}))) as { error?: string; message?: string }
  if (!response.ok) {
    throw new Error(payload.error ?? payload.message ?? 'Wallet action failed.')
  }
}

function MemberAmountForm({
  title,
  action,
  memberField,
  submitLabel,
}: {
  title: string
  action: string
  memberField: 'toUserId' | 'userId'
  submitLabel: string
}) {
  const [member, setMember] = useState<PickedMember | null>(null)
  const [amountInPaise, setAmountInPaise] = useState(0)
  const [tpin, setTpin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey(action))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!member) {
      setError('Choose a member.')
      return
    }
    if (amountInPaise <= 0) {
      setError('Enter a valid amount in rupees.')
      return
    }
    setProcessing(true)
    setError(null)
    try {
      await postAccountAction(action, {
        [memberField]: member.id,
        amount: amountInPaise,
        tpin,
        idempotencyKey,
      })
      setAmountInPaise(0)
      setTpin('')
      setMember(null)
      setIdempotencyKey(createIdempotencyKey(action))
      router.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wallet action failed.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <FormCard title={title}>
      <form onSubmit={(event) => void submit(event)}>
        <FormStack>
          <MemberPicker label="Member" value={member} onChange={setMember} />
          <label className="profile-form__label">
            Amount (₹)
            <RupeeAmountInput
              valueInPaise={amountInPaise}
              onChangePaise={setAmountInPaise}
              disabled={processing}
              wrapClassName="wallet-modal__amount-wrap"
            />
          </label>
          <PinInput name={`${action}-tpin`} label="Transaction PIN" value={tpin} onChange={setTpin} />
          {error ? <p className="wallet-modal__error">{error}</p> : null}
          <DashboardButton type="submit" disabled={processing}>
            {submitLabel}
          </DashboardButton>
        </FormStack>
      </form>
    </FormCard>
  )
}

export default function AccountLedger({
  account,
  transactions,
  canLoadBalance,
  canFilterByType,
  canExportLedger,
  canTransfer,
  favorites,
  filters,
}: {
  account: AccountView
  transactions: {
    data: Txn[]
    meta: { total: number; perPage: number; currentPage: number; lastPage: number }
  }
  canLoadBalance: boolean
  canFilterByType: boolean
  canExportLedger: boolean
  canTransfer: boolean
  favorites: Array<{ id: number; fullName: string | null; email: string; roleName: string | null }>
  filters: { type: string | null }
  viewerId: number
}) {
  const [showLoad, setShowLoad] = useState(false)

  return (
    <>
      <Head title="My Ledger" />
      <AdminListPage
        breadcrumb={[{ label: 'Home', href: '/dashboard' }, { label: 'My Ledger' }]}
        title="My Ledger"
        count={transactions.meta.total}
        headerAction={
          <>
            {canLoadBalance ? (
              <button type="button" className="dash-btn dash-btn--primary" onClick={() => setShowLoad(true)}>
                Load balance
              </button>
            ) : null}
            {canExportLedger ? (
              <a href="/account/export" className="dash-btn dash-btn--secondary">
                Export CSV
              </a>
            ) : null}
          </>
        }
      >
        <div className="profile-card">
          <p>Balance {formatRupeeFromPaise(account.balance)}</p>
          <p>Spendable {formatRupeeFromPaise(account.spendable)}</p>
          <p>Locked {formatRupeeFromPaise(account.lockedBalance)}</p>
        </div>

        {canTransfer ? (
          <MemberAmountForm
            title="Transfer to downline"
            action="/account/transfer"
            memberField="toUserId"
            submitLabel="Transfer"
          />
        ) : null}

        <Guard for="account.revert">
          <MemberAmountForm
            title="Revert from downline"
            action="/account/revert"
            memberField="userId"
            submitLabel="Revert"
          />
        </Guard>
        <Guard for="account.lock">
          <MemberAmountForm
            title="Lock downline balance"
            action="/account/lock"
            memberField="userId"
            submitLabel="Lock"
          />
        </Guard>
        <Guard for="account.unlock">
          <MemberAmountForm
            title="Unlock downline balance"
            action="/account/unlock"
            memberField="userId"
            submitLabel="Unlock"
          />
        </Guard>

        {favorites.length > 0 ? (
          <FormCard title="Favorites">
            {favorites.map((favorite) => (
              <p key={favorite.id}>
                <Link href={`/members/${favorite.id}/ledger`}>
                  {favorite.fullName ?? favorite.email}
                </Link>
              </p>
            ))}
          </FormCard>
        ) : null}

        {canFilterByType ? (
          <Form action="/account" method="get" className="profile-form">
            <input className="profile-form__input" name="type" defaultValue={filters.type ?? ''} />
            <DashboardButton type="submit" variant="secondary">
              Filter
            </DashboardButton>
          </Form>
        ) : null}

        <DataTable
          data={transactions.data}
          emptyMessage="No ledger entries"
          columns={[
            { key: 'createdAt', header: 'When' },
            { key: 'type', header: 'Type' },
            { key: 'channel', header: 'Channel' },
            {
              key: 'amount',
              header: 'Amount',
              align: 'right',
              render: (row) => formatRupeeFromPaise(row.amount),
            },
            { key: 'description', header: 'Description' },
          ]}
        />
        <Pagination
          meta={transactions.meta}
          baseUrl="/account"
          params={{ type: filters.type }}
        />
      </AdminListPage>
      {showLoad ? <LoadBalanceModal onClose={() => setShowLoad(false)} /> : null}
    </>
  )
}
