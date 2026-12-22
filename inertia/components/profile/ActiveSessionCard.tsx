import { DashboardButton } from '~/components/forms/DashboardButton'

export type ActiveSessionData = {
  id: number
  deviceLabel: string
  ipAddress: string | null
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

export function ActiveSessionCard({
  session,
  onRevoke,
}: {
  session: ActiveSessionData
  onRevoke: () => void
}) {
  return (
    <article
      className={`sess-card${session.isCurrent ? ' sess-card--current' : ''}`}
      aria-label={session.deviceLabel}
    >
      <header className="sess-card__header">
        <div className="sess-card__identity">
          <h3 className="sess-card__title">{session.deviceLabel}</h3>
          <p className="sess-card__platform">{session.ipAddress ?? 'IP not available'}</p>
        </div>
        <div className="sess-card__action">
          {session.isCurrent ? (
            <span className="sess-badge sess-badge--current">
              <span className="sess-badge__dot" aria-hidden />
              This device
            </span>
          ) : (
            <DashboardButton type="button" variant="danger" size="xs" onClick={onRevoke}>
              Sign out
            </DashboardButton>
          )}
        </div>
      </header>
    </article>
  )
}
