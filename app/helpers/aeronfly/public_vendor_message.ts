export function publicVendorMessage(body: unknown) {
  if (!body || typeof body !== 'object') {
    return null
  }
  const record = body as Record<string, unknown>
  const error = record.error
  const description =
    error && typeof error === 'object' && !Array.isArray(error)
      ? (error as Record<string, unknown>).description
      : null
  const message = typeof description === 'string' ? description : record.message
  if (typeof message !== 'string') {
    return null
  }
  const text = message.trim()
  if (!text || text.length > 160 || /secret|client-id|password/i.test(text)) {
    return null
  }
  return text
}
