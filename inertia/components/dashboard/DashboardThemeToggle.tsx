import { useEffect, useState } from 'react'
import {
  applyColorScheme,
  resolveColorScheme,
  toggleColorScheme,
  type ColorScheme,
} from '~/lib/color_scheme'

function IconSun() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="4" fill="currentColor" />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconMoon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 14.5A8.5 8.5 0 119.5 3 7 7 0 0021 14.5z"
        fill="currentColor"
      />
    </svg>
  )
}

export default function DashboardThemeToggle() {
  const [scheme, setScheme] = useState<ColorScheme>('light')

  useEffect(() => {
    const current = resolveColorScheme()
    setScheme(current)
    applyColorScheme(current)
  }, [])

  useEffect(() => {
    const sync = () => setScheme(resolveColorScheme())
    window.addEventListener('latrix:color-scheme', sync)
    return () => window.removeEventListener('latrix:color-scheme', sync)
  }, [])

  const isDark = scheme === 'dark'

  return (
    <button
      type="button"
      className="dashboard-theme-toggle"
      onClick={() => setScheme(toggleColorScheme())}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
    >
      {isDark ? <IconSun /> : <IconMoon />}
    </button>
  )
}
