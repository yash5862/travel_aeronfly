import { Duration } from 'luxon'
import config from '@adonisjs/core/services/config'

export function sessionMaxInactiveDuration(): Duration {
  const age = config.get('session.age', '2h')

  if (typeof age === 'number') {
    return Duration.fromMillis(age)
  }

  const raw = String(age).trim()
  const match = /^(\d+(?:\.\d+)?)(ms|s|m|h|d|w)$/i.exec(raw)

  if (!match) {
    return Duration.fromObject({ hours: 2 })
  }

  const value = Number(match[1])
  const unit = match[2].toLowerCase()

  switch (unit) {
    case 'ms':
      return Duration.fromMillis(value)
    case 's':
      return Duration.fromObject({ seconds: value })
    case 'm':
      return Duration.fromObject({ minutes: value })
    case 'h':
      return Duration.fromObject({ hours: value })
    case 'd':
      return Duration.fromObject({ days: value })
    case 'w':
      return Duration.fromObject({ weeks: value })
    default:
      return Duration.fromObject({ hours: 2 })
  }
}
