import { useCallback, useEffect, useState } from 'react'
import { PinInput } from '~/components/forms'
import { RupeeAmountInput } from '~/components/ui/RupeeAmountInput'
import { Guard } from '~/utils/permissions'
import { csrfToken } from '~/lib/csrf'
import { createIdempotencyKey } from '~/lib/idempotency'
import { MemberWalletBalanceCell } from '~/components/members/MemberWalletBalanceCell'
import { OverlayPortal } from '~/components/ui/OverlayPortal'
import '~/css/wallet.css'
import { router, usePage, Link } from '@inertiajs/react'

type WalletAction = 'transfer' | 'revert' | 'lock' | 'unlock'

type WalletPayload = {
  member: {
    id: number
    email: string
    fullName: string | null
    roleName: string | null
  }
  wallet: {
    balance: number
    lockedBalance: number
    spendable: number
    totalBalance?: number
  }
  maxTransferPaise?: number
  isFavorite: boolean
  permissions: {
    transfer: boolean
    revert: boolean
    lock: boolean
    unlock: boolean
    favoriteManage: boolean
  }
}

const ACTION_LABELS: Record<WalletAction, string> = {
  transfer: 'Transfer',
  revert: 'Revert',
  lock: 'Lock',
  unlock: 'Unlock',
}

const WALLET_ACTIONS: WalletAction[] = ['transfer', 'revert', 'lock', 'unlock']

export default function MemberWalletModal({
  memberId,
  onClose,
  onSuccess,
}: {
  memberId: number
  onClose: () => void
  onSuccess?: () => void
}) {
  const { props } = usePage<{ userPermissions?: string[] }>()
  const canViewWalletBreakdown = (props.userPermissions ?? []).includes('account.viewMemberBalance')
  const [data, setData] = useState<WalletPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [action, setAction] = useState<WalletAction>('transfer')
  const [amountInPaise, setAmountInPaise] = useState(0)
  const [description, setDescription] = useState('')
  const [tpin, setTpin] = useState('')
  const [processing, setProcessing] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey('wallet-modal'))

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetch(`/members/${memberId}/wallet.json`, { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { message?: string; error?: string }
          throw new Error(body.message ?? body.error ?? 'Failed to load wallet')
        }
        return res.json() as Promise<WalletPayload>
      })
      .then((payload) => {
        if (cancelled) return
        setData(payload)
        const enabled = WALLET_ACTIONS.filter((key) => payload.permissions[key])
        setAction(enabled[0] ?? 'transfer')
        setLoading(false)
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [memberId])

  const submit = useCallback(async () => {
    if (!data || amountInPaise <= 0) return
    if (!/^\d{4}$/.test(tpin)) {
      setError('Enter your 4-digit Transaction PIN.')
      return
    }
    setProcessing(true)
    const routes: Record<WalletAction, { url: string; body: Record<string, unknown> }> = {
      transfer: {
        url: '/account/transfer',
        body: { toUserId: memberId, amount: amountInPaise, description, tpin, idempotencyKey },
      },
      revert: {
        url: '/account/revert',
        body: { userId: memberId, amount: amountInPaise, description, tpin, idempotencyKey },
      },
      lock: {
        url: '/account/lock',
        body: { userId: memberId, amount: amountInPaise, description, tpin, idempotencyKey },
      },
      unlock: {
        url: '/account/unlock',
        body: { userId: memberId, amount: amountInPaise, description, tpin, idempotencyKey },
      },
    }
    try {
      const res = await fetch(routes[action].url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-XSRF-TOKEN': csrfToken(),
        },
        body: JSON.stringify(routes[action].body),
      })
      const payload = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) {
        setError(payload.error ?? payload.message ?? `${ACTION_LABELS[action]} failed.`)
        return
      }
      router.reload({ only: ['accountBalance', 'accountLockedBalance', 'members'] })
      onSuccess?.()
      onClose()
    } catch {
      setError(`${ACTION_LABELS[action]} failed. Please try again.`)
    } finally {
      setProcessing(false)
    }
  }, [action, amountInPaise, data, description, idempotencyKey, memberId, onClose, onSuccess, tpin])

  const enabledActions = data ? WALLET_ACTIONS.filter((key) => data.permissions[key]) : []
  const displayName = data?.member.fullName ?? data?.member.email ?? 'Member'
  const canSubmit = data ? data.permissions[action] : false

  return (
    <OverlayPortal>
      <div className="wallet-modal-overlay" onClick={onClose}>
        <div className="wallet-modal wallet-modal--wide" onClick={(event) => event.stopPropagation()}>
          <div className="wallet-modal__header">
            <h4>Wallet — {displayName}</h4>
            <button type="button" className="wallet-modal__close" onClick={onClose}>
              &times;
            </button>
          </div>
          {loading ? (
            <div className="wallet-modal__body">
              <p className="wallet-modal__hint">Loading wallet…</p>
            </div>
          ) : error && !data ? (
            <div className="wallet-modal__body">
              <p className="wallet-modal__error">{error}</p>
            </div>
          ) : data ? (
            <>
              <div className="wallet-modal__body">
                <div className="wallet-modal__recipient">
                  <div>
                    <div className="wallet-user-card__name">{displayName}</div>
                    {data.member.roleName ? (
                      <div className="wallet-user-card__role">{data.member.roleName}</div>
                    ) : null}
                  </div>
                </div>
                <div className="wallet-modal__balances">
                  <MemberWalletBalanceCell
                    balance={data.wallet.balance}
                    lockedBalance={data.wallet.lockedBalance}
                    spendable={data.wallet.spendable}
                    showBreakdown={canViewWalletBreakdown}
                  />
                </div>
                <Guard for="account.viewMemberLedger">
                  <Link href={`/members/${memberId}/ledger`} className="dash-btn dash-btn--secondary dash-btn--xs">
                    View full ledger
                  </Link>
                </Guard>
                {enabledActions.length > 1 ? (
                  <div className="wallet-action-tabs">
                    {enabledActions.map((key) => (
                      <button
                        key={key}
                        type="button"
                        className={`wallet-action-tabs__btn wallet-action-tabs__btn--${key}${action === key ? ' wallet-action-tabs__btn--active' : ''}`}
                        onClick={() => {
                          setAction(key)
                          setAmountInPaise(0)
                          setTpin('')
                          setIdempotencyKey(createIdempotencyKey('wallet-modal'))
                        }}
                      >
                        {ACTION_LABELS[key]}
                      </button>
                    ))}
                  </div>
                ) : null}
                {canSubmit ? (
                  <>
                    <label className="wallet-modal__label">
                      Amount (₹)
                      <RupeeAmountInput
                        valueInPaise={amountInPaise}
                        onChangePaise={setAmountInPaise}
                        disabled={processing}
                      />
                    </label>
                    <label className="wallet-modal__label">
                      Note (optional)
                      <input
                        type="text"
                        className="wallet-modal__input"
                        value={description}
                        onChange={(event) => setDescription(event.target.value)}
                      />
                    </label>
                    <div className="wallet-modal__tpin">
                      <PinInput name="tpin" label="Transaction PIN" value={tpin} onChange={setTpin} />
                    </div>
                    {error ? <p className="wallet-modal__error">{error}</p> : null}
                  </>
                ) : null}
              </div>
              <div className="wallet-modal__footer">
                <button type="button" className="dash-btn dash-btn--secondary" onClick={onClose}>
                  Cancel
                </button>
                {canSubmit ? (
                  <button
                    type="button"
                    className={`dash-btn wallet-action-submit wallet-action-submit--${action}`}
                    disabled={processing || amountInPaise <= 0 || tpin.length !== 4}
                    onClick={() => void submit()}
                  >
                    {processing ? 'Processing…' : ACTION_LABELS[action]}
                  </button>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </OverlayPortal>
  )
}
