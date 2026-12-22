import { useState } from 'react'
import DashboardBreadcrumb from '~/components/dashboard/DashboardBreadcrumb'
import ProfileSidebar from '~/components/dashboard/ProfileSidebar'
import { DashboardButton, PinInput } from '~/components/forms'
import { RecoveryCodesPanel } from '~/components/two_factor/RecoveryCodesPanel'
import { TotpQrScanPanel } from '~/components/two_factor/TotpQrScanPanel'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'
import { usePage, Form } from '@inertiajs/react'

type TotpPageProps = {
  isTotpEnabled: boolean
  hasPendingEnrollment: boolean
  qrCodeDataUrl?: string
  manualSecret?: string
  recoveryCodes?: string[]
}

export default function Profile2fa({
  isTotpEnabled,
  hasPendingEnrollment,
  qrCodeDataUrl,
  manualSecret,
  recoveryCodes = [],
}: TotpPageProps) {
  const { url } = usePage()
  const [otpValue, setOtpValue] = useState('')

  const showRecoveryCodes = recoveryCodes.length > 0
  const showQrStep = hasPendingEnrollment && !showRecoveryCodes
  const currentStep = showRecoveryCodes ? 3 : showQrStep ? 2 : isTotpEnabled ? 0 : 1

  return (
    <>
      <DashboardBreadcrumb
        items={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Profile', href: '/dashboard/profile' },
          { label: '2FA Setup' },
        ]}
      />

      <div className="profile-layout">
        <ProfileSidebar currentPath={url.split('?')[0]} />

        <div className="profile-content">
          {!isTotpEnabled && (
            <div className="tpin-steps">
              <div
                className={`tpin-steps__item${currentStep >= 1 ? ' tpin-steps__item--active' : ''}`}
              >
                <span className="tpin-steps__number">1</span>
                <span className="tpin-steps__label">Scan QR</span>
              </div>
              <div className="tpin-steps__line" />
              <div
                className={`tpin-steps__item${currentStep >= 2 ? ' tpin-steps__item--active' : ''}`}
              >
                <span className="tpin-steps__number">2</span>
                <span className="tpin-steps__label">Verify</span>
              </div>
              <div className="tpin-steps__line" />
              <div
                className={`tpin-steps__item${currentStep >= 3 ? ' tpin-steps__item--active' : ''}`}
              >
                <span className="tpin-steps__number">3</span>
                <span className="tpin-steps__label">Recovery</span>
              </div>
            </div>
          )}

          {isTotpEnabled && !showRecoveryCodes && (
            <div className="profile-card tpin-card">
              <h2 className="profile-card__title">Two-Factor Authentication</h2>
              <p className="profile-card__subtitle">
                2FA is currently <strong>enabled</strong>. Your account is protected with an
                authenticator app.
              </p>
              <div className="profile-card__divider" />
              <Form action="/dashboard/profile/2fa/disable" method="post">
                {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
                  <div className="profile-form tpin-disable-section">
                    <p className="tpin-disable-warning">
                      To disable 2FA, confirm your password below.
                    </p>
                    <div className="profile-form__group">
                      <input
                        type="password"
                        name="currentPassword"
                        placeholder="Current password"
                        className="profile-form__input"
                        autoComplete="current-password"
                        required
                      />
                      {errors.currentPassword ? (
                        <span className="profile-form__error">{errors.currentPassword}</span>
                      ) : null}
                    </div>
                    <div className="profile-form__actions">
                      <DashboardButton type="submit" variant="danger" loading={processing}>
                        Disable 2FA
                      </DashboardButton>
                    </div>
                  </div>
                )}
              </Form>
            </div>
          )}

          {!isTotpEnabled && !hasPendingEnrollment && !showRecoveryCodes && (
            <div className="profile-card tpin-card">
              <h2 className="profile-card__title">Enable Two-Factor Authentication</h2>
              <p className="profile-card__subtitle">
                Add an extra layer of security to your account using an authenticator app.
              </p>
              <div className="profile-card__divider" />
              <Form action="/dashboard/profile/2fa/enroll" method="post">
                {({ processing }: { processing: boolean }) => (
                  <div className="profile-form__actions">
                    <DashboardButton type="submit" loading={processing}>
                      Set up 2FA
                    </DashboardButton>
                  </div>
                )}
              </Form>
            </div>
          )}

          {showQrStep && (
            <div className="profile-card tpin-card">
              <h2 className="profile-card__title">Scan QR Code</h2>
              <p className="profile-card__subtitle">
                Open your authenticator app (Google Authenticator, Authy, etc.) and scan this QR
                code
              </p>

              <div className="profile-card__divider" />

              <TotpQrScanPanel qrCodeDataUrl={qrCodeDataUrl} manualSecret={manualSecret} />

              <div className="profile-card__divider" />

              <h3 className="profile-card__title" style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Verify Code
              </h3>
              <p className="profile-card__subtitle">
                Enter the 6-digit code from your authenticator app
              </p>

              <Form action="/dashboard/profile/2fa/verify" method="post" className="profile-form">
                {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
                  <>
                    <PinInput
                      name="code"
                      label="Authenticator code"
                      length={6}
                      value={otpValue}
                      onChange={setOtpValue}
                      error={errors.code}
                      masked={false}
                      className="pin-input--otp"
                      autoFocus
                    />
                    <p className="profile-form__hint">
                      The code refreshes every 30 seconds in your authenticator app
                    </p>
                    <div className="profile-form__actions">
                      <DashboardButton
                        type="submit"
                        loading={processing}
                        disabled={otpValue.length < 6}
                      >
                        Verify & show recovery codes
                      </DashboardButton>
                    </div>
                  </>
                )}
              </Form>
            </div>
          )}

          {showRecoveryCodes && (
            <div className="profile-card tpin-card">
              <h2 className="profile-card__title">Recovery Codes</h2>
              <p className="profile-card__subtitle">
                Save these recovery codes in a safe place. Each code can only be used once if you
                lose access to your authenticator app.
              </p>

              <div className="profile-card__divider" />

              <RecoveryCodesPanel
                recoveryCodes={recoveryCodes}
                footer={
                  <Form action="/dashboard/profile/2fa/recovery-ack" method="post">
                    {({ processing }: { processing: boolean }) => (
                      <div className="profile-form__actions">
                        <DashboardButton type="submit" loading={processing}>
                          Done
                        </DashboardButton>
                      </div>
                    )}
                  </Form>
                }
              />
            </div>
          )}
        </div>
      </div>
    </>
  )
}
