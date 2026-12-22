import { useRef, useState } from 'react'
import DashboardBreadcrumb from '~/components/dashboard/DashboardBreadcrumb'
import ProfileSidebar from '~/components/dashboard/ProfileSidebar'
import { ConfirmDialog } from '~/components/ui/ConfirmDialog'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { usePage, Form } from '@inertiajs/react'

type FormActions = {
  submit: () => void
}

export default function ProfilePassword() {
  const { url } = usePage()
  const formActionsRef = useRef<FormActions | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(false)

  const openConfirm = () => {
    const form = document.querySelector(
      '.profile-content form.profile-form'
    ) as HTMLFormElement | null
    if (form && !form.reportValidity()) {
      return
    }

    setConfirmOpen(true)
  }

  const confirmUpdate = () => {
    setConfirmOpen(false)
    formActionsRef.current?.submit()
  }

  return (
    <>
      <DashboardBreadcrumb
        items={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Profile', href: '/dashboard/profile' },
          { label: 'Change Password' },
        ]}
      />

      <div className="profile-layout">
        <ProfileSidebar currentPath={url.split('?')[0]} />

        <div className="profile-content">
          <div className="profile-card">
            <h2 className="profile-card__title">Change Password</h2>
            <p className="profile-card__subtitle">
              Update your password to keep your account secure.
            </p>

            <div className="profile-card__divider" />

            <Form
              action="/dashboard/profile/password"
              method="put"
              className="profile-form"
              resetOnSuccess={['currentPassword', 'newPassword', 'newPasswordConfirmation']}
              onSuccess={() => setRevokeOtherSessions(false)}
            >
              {({ errors, processing, submit }: { errors: Record<string, string>; processing: boolean; submit: () => void }) => {
                formActionsRef.current = { submit }

                return (
                  <>
                    <input
                      type="hidden"
                      name="revokeOtherSessions"
                      value={revokeOtherSessions ? '1' : '0'}
                    />

                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="currentPassword">
                        Current password
                      </label>
                      <input
                        className={`profile-form__input${errors.currentPassword ? ' profile-form__input--error' : ''}`}
                        type="password"
                        id="currentPassword"
                        name="currentPassword"
                        placeholder="Enter current password"
                        autoComplete="current-password"
                        required
                      />
                      {errors.currentPassword ? (
                        <span className="profile-form__error">{errors.currentPassword}</span>
                      ) : null}
                    </div>

                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="newPassword">
                        New password
                      </label>
                      <input
                        className={`profile-form__input${errors.newPassword ? ' profile-form__input--error' : ''}`}
                        type="password"
                        id="newPassword"
                        name="newPassword"
                        placeholder="Minimum 8 characters"
                        autoComplete="new-password"
                        required
                        minLength={8}
                      />
                      {errors.newPassword ? (
                        <span className="profile-form__error">{errors.newPassword}</span>
                      ) : null}
                    </div>

                    <div className="profile-form__group">
                      <label className="profile-form__label" htmlFor="newPasswordConfirmation">
                        Confirm new password
                      </label>
                      <input
                        className={`profile-form__input${errors.newPasswordConfirmation ? ' profile-form__input--error' : ''}`}
                        type="password"
                        id="newPasswordConfirmation"
                        name="newPasswordConfirmation"
                        placeholder="Re-enter new password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                      />
                      {errors.newPasswordConfirmation ? (
                        <span className="profile-form__error">
                          {errors.newPasswordConfirmation}
                        </span>
                      ) : null}
                    </div>

                    <div className="profile-form__actions">
                      <button
                        type="button"
                        className="profile-form__btn profile-form__btn--primary"
                        disabled={processing}
                        onClick={openConfirm}
                      >
                        {processing ? 'Updating…' : 'Update password'}
                      </button>
                    </div>
                  </>
                )
              }}
            </Form>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Update password?"
        message="Your login password will be changed. You can sign out all other active sessions on other devices. This browser will stay signed in."
        confirmLabel="Update password"
        onConfirm={confirmUpdate}
        onCancel={() => {
          setConfirmOpen(false)
          setRevokeOtherSessions(false)
        }}
      >
        <label className="dash-confirm__checkbox-option">
          <input
            type="checkbox"
            checked={revokeOtherSessions}
            onChange={(event) => setRevokeOtherSessions(event.target.checked)}
          />
          <span>Sign out all other active sessions</span>
        </label>
      </ConfirmDialog>
    </>
  )
}
