import { Form, Link } from '@inertiajs/react'

export default function ForgotPassword() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <h2 className="auth-card__title">Reset password</h2>
          <p className="auth-card__subtitle">
            Enter your email or mobile. We will send verification codes to both your registered
            email and mobile.
          </p>
        </div>

        <Form action="/forgot-password" method="post" className="auth-form">
          {({ errors, processing }: { errors: Record<string, string>; processing: boolean }) => (
            <>
              <div className="auth-form__group">
                <label htmlFor="login" className="auth-form__label">
                  Email or mobile
                </label>
                <input
                  type="text"
                  name="login"
                  id="login"
                  className="auth-form__input"
                  placeholder="you@example.com or 9876543210"
                  autoComplete="username"
                />
                {errors.login ? <span className="auth-form__error">{errors.login}</span> : null}
              </div>

              <button type="submit" className="auth-form__btn" disabled={processing}>
                {processing ? 'Sending codes...' : 'Send verification codes'}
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
