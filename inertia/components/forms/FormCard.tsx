import type { ReactNode } from 'react'
import '~/css/profile.css'

export function FormCard({
  title,
  description,
  titleAddon,
  headerAction,
  children,
  className = '',
}: {
  title: string
  description?: string
  titleAddon?: ReactNode
  headerAction?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const hasBody = children !== undefined && children !== null && children !== false

  return (
    <div className={`profile-card ${className}`.trim()}>
      <div className="profile-card__header">
        <div className="profile-card__heading">
          <h2 className="profile-card__title">{title}</h2>
          {titleAddon}
        </div>
        {headerAction ? <div className="profile-card__header-action">{headerAction}</div> : null}
      </div>
      {description ? <p className="profile-card__subtitle">{description}</p> : null}
      {hasBody ? (
        <>
          <div className="profile-card__divider" />
          {children}
        </>
      ) : null}
    </div>
  )
}
