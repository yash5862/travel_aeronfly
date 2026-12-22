import { useState } from 'react'
import DashboardBreadcrumb from '~/components/dashboard/DashboardBreadcrumb'
import ProfileSidebar from '~/components/dashboard/ProfileSidebar'
import { PinInput } from '~/components/forms'
import '~/css/profile.css'
import { usePage, Form } from '@inertiajs/react'

export default function ProfileTpin({ hasTpin }: { hasTpin: boolean }) {
  const { url } = usePage()
  const [currentTpin, setCurrentTpin] = useState('')
  const [newTpin, setNewTpin] = useState('')
  const [confirmTpin, setConfirmTpin] = useState('')

  return (
    <>
      <DashboardBreadcrumb
        items={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Profile', href: '/dashboard/profile' },
          { label: 'Transaction PIN' },
        ]}
      />

      <div className="profile-layout">
        <ProfileSidebar currentPath={url.split('?')[0]} />

        <div className="profile-content">
          <div className="profile-card" style={{ maxWidth: 480 }}>
            <h2 className="profile-card__title">
              {hasTpin ? 'Change Transaction PIN' : 'Set Transaction PIN'}
            </h2>
            <p className="profile-card__subtitle">
              {hasTpin
                ? 'Enter your account password, current TPIN, and a new 4-digit PIN.'
                : 'Choose a 4-digit Transaction PIN for wallet actions.'}
            </p>

            <div className="profile-card__divider" />

            <Form
              action="/dashboard/profile/tpin"
              method="put"
              className="profile-form"
              onSuccess={() => {
                setCurrentTpin('')
                setNewTpin('')
                setConfirmTpin('')
              }}
            >
              {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
                <>
                  {hasTpin ? (
                    <>
                      <div className="profile-form__group">
                        <label className="profile-form__label" htmlFor="currentPassword">
                          Account Password
                        </label>
                        <input
                          className={`profile-form__input${errors.currentPassword ? ' profile-form__input--error' : ''}`}
                          type="password"
                          id="currentPassword"
                          name="currentPassword"
                          placeholder="Enter your account password"
                          autoComplete="current-password"
                          required
                        />
                        {errors.currentPassword ? (
                          <span className="profile-form__error">{errors.currentPassword}</span>
                        ) : null}
                      </div>

                      <PinInput
                        name="currentTpin"
                        label="Current Transaction PIN"
                        value={currentTpin}
                        onChange={setCurrentTpin}
                        error={errors.currentTpin}
                      />
                    </>
                  ) : null}

                  <PinInput
                    name="newTpin"
                    label={hasTpin ? 'New Transaction PIN' : 'Transaction PIN'}
                    value={newTpin}
                    onChange={setNewTpin}
                    error={errors.newTpin}
                  />

                  <PinInput
                    name="newTpinConfirmation"
                    label={hasTpin ? 'Confirm New Transaction PIN' : 'Confirm Transaction PIN'}
                    value={confirmTpin}
                    onChange={setConfirmTpin}
                    error={errors.newTpinConfirmation}
                  />

                  <div className="profile-form__actions">
                    <button
                      type="submit"
                      className="profile-form__btn profile-form__btn--primary"
                      disabled={
                        processing ||
                        newTpin.length < 4 ||
                        confirmTpin.length < 4 ||
                        (hasTpin && currentTpin.length < 4)
                      }
                    >
                      {processing
                        ? 'Saving...'
                        : hasTpin
                          ? 'Update Transaction PIN'
                          : 'Set Transaction PIN'}
                    </button>
                  </div>
                </>
              )}
            </Form>
          </div>
        </div>
      </div>
    </>
  )
}
