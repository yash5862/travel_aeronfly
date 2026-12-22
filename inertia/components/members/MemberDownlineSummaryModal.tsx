import { useEffect, useState } from 'react'
import { BaseDrawer } from '~/components/ui/BaseDrawer'
import { formatRupeeFromPaise } from '~/lib/money'
import '~/css/members/downline-summary-modal.css'

type Payload = {
  stats: { members: number; walletTotalPaise: number | null }
  roleBreakdown: Record<string, number>
  subject: { id: number; fullName: string | null; email: string; roleLabel: string | null }
}

export default function MemberDownlineSummaryModal({
  memberId,
  memberName,
  onClose,
}: {
  memberId: number
  memberName: string
  onClose: () => void
}) {
  const [data, setData] = useState<Payload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/members/${memberId}/downline-summary.json`, { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load downline summary')
        return response.json() as Promise<Payload>
      })
      .then((payload) => {
        if (!cancelled) setData(payload)
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [memberId])

  return (
    <BaseDrawer open onClose={onClose} ariaLabel={`Downline summary — ${memberName}`} className="member-downline-summary-drawer">
      <div className="base-drawer__header">
        <h2 className="base-drawer__title">Downline summary — {memberName}</h2>
        {data?.subject.roleLabel ? (
          <p className="member-downline-summary-drawer__subtitle">{data.subject.roleLabel}</p>
        ) : null}
      </div>
      <div className="base-drawer__body member-downline-summary-drawer__body">
        {error ? <p className="member-downline-summary-drawer__error">{error}</p> : null}
        {!data && !error ? <p className="member-downline-summary-drawer__hint">Loading summary…</p> : null}
        {data ? (
          <div className="member-downline-summary-drawer__content">
            <p>Members in downline: {data.stats.members}</p>
            {data.stats.walletTotalPaise !== null ? (
              <p>Downline wallet total: {formatRupeeFromPaise(data.stats.walletTotalPaise)}</p>
            ) : null}
            <div>
              <h3 className="downline-report-section__title">By role</h3>
              {Object.entries(data.roleBreakdown).length === 0 ? (
                <p className="member-downline-summary-drawer__hint">No downline members.</p>
              ) : (
                <ul>
                  {Object.entries(data.roleBreakdown).map(([roleName, count]) => (
                    <li key={roleName}>
                      {roleName}: {count}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </BaseDrawer>
  )
}
