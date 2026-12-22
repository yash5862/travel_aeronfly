import type { KeyboardEvent } from 'react'

type Props = {
  src: string | null | undefined
  initials: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
  loading?: 'lazy' | 'eager'
  alt?: string
  onClick?: () => void
}

function interactiveProps(onClick?: () => void) {
  if (!onClick) {
    return {}
  }

  return {
    onClick,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onClick()
      }
    },
    role: 'button' as const,
    tabIndex: 0,
  }
}

const sizeMap = {
  sm: 'profile-avatar--sm',
  md: 'profile-avatar--md',
  lg: 'profile-avatar--lg',
} as const

export default function ProfileAvatar({
  src,
  initials,
  size = 'md',
  className = '',
  loading = 'eager',
  alt = 'Profile',
  onClick,
}: Props) {
  const sizeClass = sizeMap[size]
  const interactive = interactiveProps(onClick)

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        className={`profile-avatar profile-avatar--img ${sizeClass} ${className}`.trim()}
        {...interactive}
      />
    )
  }

  return (
    <span
      className={`profile-avatar ${sizeClass} ${className}`.trim()}
      aria-hidden={onClick ? undefined : true}
      {...interactive}
    >
      {initials}
    </span>
  )
}
