import { useEffect, useRef, useState } from 'react'
import { formatRupeeFromPaise } from '~/lib/money'
import { IconWallet } from '~/components/dashboard/icons'
import { usePage, Link } from '@inertiajs/react'

export default function WalletPopup() {
  const { props } = usePage<{ accountBalance?: number }>()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const balance = props.accountBalance ?? 0

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [open])

  return (
    <div className="wallet-popup-root" ref={rootRef}>
      <button
        type="button"
        className="wallet-popup-trigger"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <IconWallet className="dashboard-balance__icon" />
        {formatRupeeFromPaise(balance)}
      </button>
      {open ? (
        <div className="wallet-popup__panel" role="dialog" aria-label="Wallet balance">
          <div className="wallet-popup__balances wallet-popup__balances--single">
            <div className="wallet-popup__balance-item wallet-popup__balance-item--available">
              <span className="wallet-popup__balance-label">Available balance</span>
              <span className="wallet-popup__balance-value">{formatRupeeFromPaise(balance)}</span>
            </div>
          </div>
          <Link href="/account" className="wallet-popup__view-more" onClick={() => setOpen(false)}>
            View ledger
          </Link>
        </div>
      ) : null}
    </div>
  )
}
