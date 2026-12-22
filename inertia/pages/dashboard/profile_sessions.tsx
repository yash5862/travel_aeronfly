import { useMemo, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import DashboardBreadcrumb from '~/components/dashboard/DashboardBreadcrumb'
import ProfileSidebar from '~/components/dashboard/ProfileSidebar'
import { ActiveSessionCard, type ActiveSessionData } from '~/components/profile/ActiveSessionCard'
import { DashboardButton } from '~/components/forms/DashboardButton'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import '~/css/profile.css'
import '~/css/profile_sessions.css'
import '~/css/dashboard_ui.css'

type Props = {
  sessions: ActiveSessionData[]
  tracksCurrentDevice: boolean
  sessionMaxAgeLabel: string
}

export default function ProfileSessions({
  sessions,
  tracksCurrentDevice,
  sessionMaxAgeLabel,
}: Props) {
  const { url } = usePage()
  const [revokeTarget, setRevokeTarget] = useState<ActiveSessionData | null>(null)
  const [revokeOthersOpen, setRevokeOthersOpen] = useState(false)
  const [processing, setProcessing] = useState(false)

  const otherSessions = useMemo(() => sessions.filter((session) => !session.isCurrent), [sessions])

  const revokeSession = () => {
    if (!revokeTarget) return

    setProcessing(true)
    router.delete(`/dashboard/profile/sessions/${revokeTarget.id}`, {
      preserveScroll: true,
      onFinish: () => {
        setProcessing(false)
        setRevokeTarget(null)
      },
    })
  }

  const revokeOtherSessions = () => {
    setProcessing(true)
    router.post(
      '/dashboard/profile/sessions/revoke-others',
      {},
      {
        preserveScroll: true,
        onFinish: () => {
          setProcessing(false)
          setRevokeOthersOpen(false)
        },
      }
    )
  }

  return (
    <>
      <DashboardBreadcrumb
        items={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Profile', href: '/dashboard/profile' },
          { label: 'Active Sessions' },
        ]}
      />

      <div className="profile-layout">
        <ProfileSidebar currentPath={url.split('?')[0]} />

        <div className="profile-content">
          <section className="sess-panel" aria-labelledby="sess-panel-title">
            <header className="sess-panel__header">
              <div className="sess-panel__intro">
                <div className="sess-panel__title-row">
                  <h2 id="sess-panel-title" className="sess-panel__title">
                    Active sessions
                  </h2>
                  {sessions.length > 0 ? (
                    <span className="sess-panel__count">{sessions.length} active</span>
                  ) : null}
                </div>
                <p className="sess-panel__subtitle">
                  Devices signed in to your account. Sessions expire after {sessionMaxAgeLabel} of
                  inactivity.
                </p>
              </div>
              {otherSessions.length > 0 ? (
                <DashboardButton
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => setRevokeOthersOpen(true)}
                >
                  Sign out others
                </DashboardButton>
              ) : null}
            </header>

            {!tracksCurrentDevice ? (
              <p className="sess-panel__hint">
                Sign out and sign in again to track this browser as your current device.
              </p>
            ) : null}

            {sessions.length === 0 ? (
              <p className="sess-panel__empty">No active sessions are being tracked right now.</p>
            ) : (
              <div className="sess-list" role="list">
                {sessions.map((session) => (
                  <div key={session.id} role="listitem">
                    <ActiveSessionCard
                      session={session}
                      onRevoke={() => setRevokeTarget(session)}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={revokeTarget !== null}
        title="Sign out device?"
        message={revokeTarget ? `${revokeTarget.deviceLabel} will be signed out immediately.` : ''}
        confirmLabel="Sign out"
        loading={processing}
        onConfirm={revokeSession}
        onCancel={() => setRevokeTarget(null)}
      />

      <ConfirmDialog
        open={revokeOthersOpen}
        title="Sign out all other devices?"
        message={`This will end ${otherSessions.length} other active session${otherSessions.length === 1 ? '' : 's'}. Your current browser will stay signed in.`}
        confirmLabel="Sign out others"
        loading={processing}
        onConfirm={revokeOtherSessions}
        onCancel={() => setRevokeOthersOpen(false)}
      />
    </>
  )
}
