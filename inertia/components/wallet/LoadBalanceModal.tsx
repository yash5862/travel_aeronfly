import { useCallback, useState } from 'react'
import { router } from '@inertiajs/react'
import { PinInput } from '~/components/forms'
import { RupeeAmountInput } from '~/components/ui/RupeeAmountInput'
import { OverlayPortal } from '~/components/ui/OverlayPortal'
import { csrfToken } from '~/lib/csrf'
import { createIdempotencyKey } from '~/lib/idempotency'
import '~/css/wallet.css'

export default function LoadBalanceModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess?: () => void
}) {
  const [amountInPaise, setAmountInPaise] = useState(0)
  const [description, setDescription] = useState('')
  const [tpin, setTpin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [idempotencyKey] = useState(() => createIdempotencyKey('account-load'))

  const submit = useCallback(async () => {
    if (amountInPaise <= 0) {
      setError('Enter a valid amount in rupees.')
      return
    }
    if (!/^\d{4}$/.test(tpin)) {
      setError('Enter your 4-digit Transaction PIN.')
      return
    }
    setProcessing(true)
    try {
      const res = await fetch('/account/load', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-XSRF-TOKEN': csrfToken(),
        },
        body: JSON.stringify({
          amount: amountInPaise,
          description: description.trim() || undefined,
          tpin,
          idempotencyKey,
        }),
      })
      const payload = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) {
        setError(payload.error ?? payload.message ?? 'Could not load balance.')
        return
      }
      router.reload({ only: ['account', 'accountBalance', 'accountLockedBalance', 'transactions'] })
      onSuccess?.()
      onClose()
    } catch {
      setError('Could not load balance. Please try again.')
    } finally {
      setProcessing(false)
    }
  }, [amountInPaise, description, idempotencyKey, onClose, onSuccess, tpin])

  return (
    <OverlayPortal>
      <div className="wallet-modal-overlay" onClick={onClose}>
        <div className="wallet-modal" onClick={(event) => event.stopPropagation()}>
          <div className="wallet-modal__header">
            <h4>Load balance</h4>
            <button type="button" className="wallet-modal__close" onClick={onClose}>
              &times;
            </button>
          </div>
          <div className="wallet-modal__body">
            <p className="wallet-modal__hint">
              Credits your own account. Enter the amount in rupees.
            </p>
            <label className="wallet-modal__field">
              <span className="wallet-modal__label">Amount (₹)</span>
              <RupeeAmountInput
                valueInPaise={amountInPaise}
                onChangePaise={setAmountInPaise}
                disabled={processing}
                placeholder="e.g. 100 or 100.50"
              />
            </label>
            <label className="wallet-modal__field">
              <span className="wallet-modal__label">Description (optional)</span>
              <input
                type="text"
                className="wallet-modal__input"
                maxLength={255}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={processing}
              />
            </label>
            <div className="wallet-modal__tpin">
              <PinInput
                name="load_balance_tpin"
                label="Transaction PIN"
                value={tpin}
                onChange={setTpin}
              />
            </div>
            {error ? <p className="wallet-modal__error">{error}</p> : null}
          </div>
          <div className="wallet-modal__footer">
            <button type="button" className="dash-btn dash-btn--secondary" onClick={onClose} disabled={processing}>
              Cancel
            </button>
            <button
              type="button"
              className="dash-btn dash-btn--primary"
              onClick={() => void submit()}
              disabled={processing || amountInPaise <= 0 || tpin.length !== 4}
            >
              {processing ? 'Loading…' : 'Load balance'}
            </button>
          </div>
        </div>
      </div>
    </OverlayPortal>
  )
}
