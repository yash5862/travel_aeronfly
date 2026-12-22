import type { ReactNode } from 'react'
import '~/css/profile.css'

export function FormActions({ children }: { children: ReactNode }) {
  return <div className="profile-form__actions">{children}</div>
}
