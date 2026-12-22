import { sessionMaxInactiveDuration } from '#helpers/session/session_max_age'

export function sessionMaxAgeLabel(): string {
  const duration = sessionMaxInactiveDuration()
  const hours = duration.as('hours')
  const minutes = duration.as('minutes')

  if (hours >= 1 && Math.abs(hours - Math.round(hours)) < 0.05) {
    const rounded = Math.round(hours)
    return `${rounded} hour${rounded === 1 ? '' : 's'}`
  }

  const roundedMinutes = Math.round(minutes)
  return `${roundedMinutes} minute${roundedMinutes === 1 ? '' : 's'}`
}
