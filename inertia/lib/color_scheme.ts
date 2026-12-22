export type ColorScheme = 'light' | 'dark'

export const COLOR_SCHEME_STORAGE_KEY = 'latrix-color-scheme'

export function readStoredColorScheme(): ColorScheme | null {
  if (typeof window === 'undefined') {
    return null
  }

  const stored = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') {
    return stored
  }

  return null
}

export function resolveColorScheme(): ColorScheme {
  return readStoredColorScheme() ?? 'light'
}

export function applyColorScheme(scheme: ColorScheme) {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.dataset.colorScheme = scheme
}

export function setColorScheme(scheme: ColorScheme) {
  localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme)
  applyColorScheme(scheme)
  window.dispatchEvent(new Event('latrix:color-scheme'))
}

export function toggleColorScheme(): ColorScheme {
  const next: ColorScheme = resolveColorScheme() === 'dark' ? 'light' : 'dark'
  setColorScheme(next)
  return next
}
