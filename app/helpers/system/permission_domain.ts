/** Domain segment for grouping permission keys (handles colon-prefixed keys if any). */
export function permissionDomain(key: string): string {
  const colonIndex = key.indexOf(':')
  if (colonIndex !== -1) {
    return key.slice(0, colonIndex)
  }
  return key.split('.')[0] ?? 'other'
}
