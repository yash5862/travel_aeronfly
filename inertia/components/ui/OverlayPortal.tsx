import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

export function OverlayPortal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body)
}
