import type { ReactNode } from 'react'
import '~/css/profile.css'

export function FormStack({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={['profile-form', className].filter(Boolean).join(' ')}>{children}</div>
}
