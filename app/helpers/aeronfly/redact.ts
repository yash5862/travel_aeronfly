const SECRET_KEYS = new Set([
  'client-secret',
  'client_secret',
  'clientSecret',
  'client-id',
  'client_id',
])

export function redactAeronflyPayload(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map((item) => redactAeronflyPayload(item))
  }

  if (!input || typeof input !== 'object') {
    return input
  }

  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SECRET_KEYS.has(key)) {
      out[key] = '[redacted]'
      continue
    }
    out[key] = value && typeof value === 'object' ? redactAeronflyPayload(value) : value
  }
  return out
}
