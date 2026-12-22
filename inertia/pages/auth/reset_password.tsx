import { Form, Link } from '@inertiajs/react'

export default function ResetPassword() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <h2 className="auth-card__title">Choose a new password</h2>
          <p className="auth-card__subtitle">
            Your email and mobile are verified. Enter and confirm your new password.
          </p>
        </div>

        <Form action="/reset-password" method="post" className="auth-form">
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
                />
                {errors.newPasswordConfirmation ? (
                  <span className="auth-form__error">{errors.newPasswordConfirmation}</span>
                ) : null}
              </div>

              <button type="submit" className="auth-form__btn" disabled={processing}>
                {processing ? 'Updating...' : 'Update password'}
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
