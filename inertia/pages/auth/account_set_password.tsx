import { Form, Link } from '@inertiajs/react'

type Props = {
  token: string
  purpose: 'activation' | 'admin_reset'
  purposeLabel: string
  expiresInHours: number
  email: string
}

export default function AccountSetPassword({
  token,
  purpose,
  purposeLabel,
  expiresInHours,
  email,
}: Props) {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <h2 className="auth-card__title">{purposeLabel}</h2>
          <p className="auth-card__subtitle">
            {purpose === 'activation'
              ? `Set a password for ${email} to activate your account and continue setup.`
              : `Choose a new password for ${email}.`}{' '}
            This link expires in {expiresInHours} hour{expiresInHours === 1 ? '' : 's'}.
          </p>
        </div>

        <Form action={`/account/set-password/${token}`} method="post" className="auth-form">
          {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
            <>
              <div className="auth-form__group">
                <label htmlFor="newPassword" className="auth-form__label">
                  New password
                </label>
                <input
                  type="password"
                  name="newPassword"
                  id="newPassword"
                  className="auth-form__input"
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                {errors.newPassword ? (
                  <span className="auth-form__error">{errors.newPassword}</span>
                ) : null}
              </div>

              <div className="auth-form__group">
                <label htmlFor="newPasswordConfirmation" className="auth-form__label">
                  Confirm new password
                </label>
                <input
                  type="password"
                  name="newPasswordConfirmation"
                  id="newPasswordConfirmation"
                  className="auth-form__input"
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
                {errors.newPasswordConfirmation ? (
                  <span className="auth-form__error">{errors.newPasswordConfirmation}</span>
                ) : null}
              </div>

              <button type="submit" className="auth-form__btn" disabled={processing}>
                {processing ? 'Saving…' : 'Set password'}
              </button>

              <p className="auth-card__footer">
                <Link href="/login" className="auth-card__link">
                  Back to sign in
                </Link>
              </p>
            </>
          )}
        </Form>
      </div>
    </div>
  )
}
