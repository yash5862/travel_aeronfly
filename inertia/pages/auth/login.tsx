import { usePage, Form, Link } from '@inertiajs/react'

type Shared = {
  flash?: { error?: string; success?: string }
  errors?: Record<string, string>
}

export default function Login() {
  const { flash, errors } = usePage<Shared>().props

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <h2 className="auth-card__title">Welcome back</h2>
          <p className="auth-card__subtitle">Sign in to Latrix Travel</p>
        </div>

        {flash?.error ? <p className="auth-form__error">{flash.error}</p> : null}
        {flash?.success ? <p className="auth-card__subtitle">{flash.success}</p> : null}

        <Form action="/login" method="post" className="auth-form">
          {({ processing }: { processing: boolean }) => (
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
                  data-invalid={errors?.login ? 'true' : undefined}
                />
                {errors?.login ? <span className="auth-form__error">{errors.login}</span> : null}
              </div>

              <div className="auth-form__group">
                <label htmlFor="password" className="auth-form__label">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  className="auth-form__input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  data-invalid={errors?.password ? 'true' : undefined}
                />
                {errors?.password ? (
                  <span className="auth-form__error">{errors.password}</span>
                ) : null}
              </div>

              <button type="submit" className="auth-form__btn" disabled={processing}>
                {processing ? 'Signing in...' : 'Sign In'}
              </button>

              <p className="auth-card__footer">
                <Link href="/forgot-password" className="auth-card__link">
                  Forgot password?
                </Link>
              </p>
            </>
          )}
        </Form>
      </div>
    </div>
  )
}
