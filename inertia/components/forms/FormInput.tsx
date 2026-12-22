import { forwardRef, type InputHTMLAttributes } from 'react'
import '~/css/profile.css'

type FormInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  ({ label, error, hint, className = '', id, name, ...props }, ref) => {
    const fieldId = id || name

    return (
      <div className="profile-form__group">
        {label ? (
          <label htmlFor={fieldId} className="profile-form__label">
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={fieldId}
          name={name}
          className={['profile-form__input', error ? 'profile-form__input--error' : '', className]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />
        {error ? <span className="profile-form__error">{error}</span> : null}
        {hint && !error ? <span className="profile-form__hint">{hint}</span> : null}
      </div>
    )
  }
)

FormInput.displayName = 'FormInput'
