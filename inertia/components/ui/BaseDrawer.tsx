import { useEffect, type ReactNode } from 'react'
import { OverlayPortal } from '~/components/ui/OverlayPortal'
import '~/css/base_drawer.css'

type BaseDrawerProps = {
  open: boolean
  onClose: () => void
  ariaLabel: string
  className?: string
  children: ReactNode
}

export function BaseDrawer({ open, onClose, ariaLabel, className, children }: BaseDrawerProps) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <OverlayPortal>
      <div className="base-drawer-overlay" onClick={onClose} role="presentation">
        <div
          className={`base-drawer-stack${className ? ` ${className}` : ''}`}
          onClick={(event) => event.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          <button type="button" className="base-drawer__close" onClick={onClose} aria-label="Close panel">
            <span aria-hidden>×</span>
          </button>
          <div className="base-drawer-panel">{children}</div>
        </div>
      </div>
    </OverlayPortal>
  )
}
