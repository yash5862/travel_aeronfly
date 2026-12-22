import { useState } from 'react'
import { ResendCodeButton } from '~/components/onboarding/ResendCodeButton'
import { PinInput } from '~/components/forms'
import '~/css/profile.css'
import { Form, Link } from '@inertiajs/react'

type ResendProps = {
  resendCooldownSeconds: number
  codeAlreadySent: boolean
}

type Props = {
  maskedEmail: string
  maskedPhone: string
  emailVerified: boolean
  phoneVerified: boolean
  emailResend: ResendProps
  phoneResend: ResendProps
}

export default function ForgotPasswordVerify({
  maskedEmail,
  maskedPhone,
  emailVerified,
  phoneVerified,
  emailResend,
  phoneResend,
}: Props) {
  const [emailCode, setEmailCode] = useState('')
  const [phoneCode, setPhoneCode] = useState('')

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--2fa">
        <div className="auth-card__header">
          <h2 className="auth-card__title">Verify email and mobile</h2>
          <p className="auth-card__subtitle">
            Enter both codes to continue. You can verify each channel in any order.
          </p>
        </div>

        <div className="auth-form">
          <section className="auth-verify-section">
            <div className="auth-verify-section__header">
              <h3 className="auth-verify-section__title">Email</h3>
              <span
                className={`auth-verify-section__status${emailVerified ? ' auth-verify-section__status--done' : ''}`}
              >
                {emailVerified ? 'Verified' : maskedEmail}
              </span>
            </div>

            {!emailVerified && (
              <Form action="/forgot-password/verify/email" method="post" className="auth-form">
                {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
                  <>
                    <PinInput
                      name="code"
                      label="Email verification code"
                      length={6}
                      value={emailCode}
                      onChange={setEmailCode}
                      error={errors.code}
                      masked={false}
                      className="pin-input--otp"
                      autoFocus={!phoneVerified}
                    />

                    <div className="auth-form__actions">
                      <button
                        type="submit"
                        className="auth-form__btn auth-form__btn--secondary"
                        disabled={processing || emailCode.length < 6}
                      >
                        {processing ? 'Verifying...' : 'Verify email'}
                      </button>

                      <ResendCodeButton
                        route="passwordReset.resendEmail"
                        sendLabel="Send email code"
                        resendLabel="Resend email code"
                        initialCooldownSeconds={emailResend.resendCooldownSeconds}
                        codeAlreadySent={emailResend.codeAlreadySent}
                      />
                    </div>
                  </>
                )}
              </Form>
            )}
          </section>

          <section className="auth-verify-section">
            <div className="auth-verify-section__header">
              <h3 className="auth-verify-section__title">Mobile</h3>
              <span
                className={`auth-verify-section__status${phoneVerified ? ' auth-verify-section__status--done' : ''}`}
              >
                {phoneVerified ? 'Verified' : maskedPhone}
              </span>
            </div>

            {!phoneVerified && (
              <Form action="/forgot-password/verify/phone" method="post" className="auth-form">
                {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
                  <>
                    <PinInput
                      name="code"
                      label="Mobile verification code"
                      length={6}
                      value={phoneCode}
                      onChange={setPhoneCode}
                      error={errors.code}
                      masked={false}
                      className="pin-input--otp"
                      autoFocus={emailVerified}
                    />

                    <div className="auth-form__actions">
                      <button
                        type="submit"
                        className="auth-form__btn auth-form__btn--secondary"
                        disabled={processing || phoneCode.length < 6}
                      >
                        {processing ? 'Verifying...' : 'Verify mobile'}
                      </button>

                      <ResendCodeButton
                        route="passwordReset.resendPhone"
                        sendLabel="Send mobile code"
                        resendLabel="Resend mobile code"
                        initialCooldownSeconds={phoneResend.resendCooldownSeconds}
                        codeAlreadySent={phoneResend.codeAlreadySent}
                      />
                    </div>
                  </>
                )}
              </Form>
            )}
          </section>

          {emailVerified && phoneVerified ? (
            <Link href="/reset-password" className="auth-form__btn">
              Continue to new password
            </Link>
          ) : null}

          <p className="auth-card__footer">
            <Link href="/forgot-password" className="auth-card__link">
              Start over
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
