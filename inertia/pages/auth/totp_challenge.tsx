import { useState } from 'react'
import { PinInput } from '~/components/forms'
import { RecoveryCodeInput, isRecoveryCodeComplete } from '~/components/forms/RecoveryCodeInput'
import '~/css/profile.css'
import { Form, Link } from '@inertiajs/react'

export default function TotpChallenge() {
  const [code, setCode] = useState('')
  const [useRecovery, setUseRecovery] = useState(false)

  const canSubmit = useRecovery ? isRecoveryCodeComplete(code) : code.length === 6

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--2fa">
        <div className="auth-card__header">
          <h2 className="auth-card__title">Two-Factor Authentication</h2>
          <p className="auth-card__subtitle">
            {useRecovery
              ? 'Enter one of your recovery codes'
              : 'Enter the 6-digit authenticator code'}
          </p>
        </div>

        <Form action="/login/totp-challenge" method="post" className="auth-form">
          {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
            <>
              {useRecovery ? (
                <RecoveryCodeInput
                  name="code"
                  label="Recovery code"
                  value={code}
                  onChange={setCode}
                  error={errors.code}
                  className="pin-input--otp pin-input--recovery-auth"
                  autoFocus
                />
              ) : (
                <PinInput
                  name="code"
                  label="Authentication code"
                  length={6}
                  value={code}
                  onChange={setCode}
                  error={errors.code}
                  masked={false}
                  className="pin-input--otp"
                  autoFocus
                />
              )}

              <button type="submit" className="auth-form__btn" disabled={processing || !canSubmit}>
                {processing ? 'Verifying...' : 'Verify'}
              </button>

              <p className="auth-card__footer">
                <button
                  type="button"
                  className="auth-card__link"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  onClick={() => {
                    setUseRecovery(!useRecovery)
                    setCode('')
                  }}
                >
                  {useRecovery ? 'Use authenticator code instead' : 'Use a recovery code instead'}
                </button>
              </p>

              <p className="auth-card__footer">
                <Link href="/login" className="auth-card__link">
                  Back to login
                </Link>
              </p>
            </>
          )}
        </Form>
      </div>
    </div>
  )
}
