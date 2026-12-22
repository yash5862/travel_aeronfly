import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import '~/css/profile.css'
import '~/css/dashboard_ui.css'

type Variant = 'primary' | 'secondary' | 'danger' | 'downline'
type Size = 'md' | 'sm' | 'xs'

type DashboardButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
  children: ReactNode
}

export const DashboardButton = forwardRef<HTMLButtonElement, DashboardButtonProps>(
  (
    { variant = 'primary', size = 'md', loading, children, className = '', disabled, ...props },
    ref
  ) => {
    if (size === 'sm' || size === 'xs') {
      const variantClass =
        variant === 'primary'
          ? 'dash-btn--primary'
          : variant === 'danger'
            ? 'dash-btn--danger'
            : variant === 'downline'
              ? 'dash-btn--downline'
              : 'dash-btn--secondary'

      return (
        <button
          ref={ref}
          type={props.type ?? 'button'}
          disabled={disabled || loading}
          className={['dash-btn', variantClass, size === 'xs' ? 'dash-btn--xs' : '', className]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {loading ? '…' : children}
        </button>
      )
    }

    const variantClass =
      variant === 'primary'
        ? 'profile-form__btn--primary'
        : variant === 'danger'
          ? 'dash-btn--danger'
          : 'profile-form__btn--outline'

    return (
      <button
        ref={ref}
        type={props.type ?? 'button'}
        disabled={disabled || loading}
        className={['profile-form__btn', variantClass, className].filter(Boolean).join(' ')}
        {...props}
      >
        {loading ? 'Please wait…' : children}
      </button>
    )
  }
)

DashboardButton.displayName = 'DashboardButton'
