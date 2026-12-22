/** Convert a rupee input string to integer paise. Returns 0 for empty or invalid input. */
export function rupeesInputToPaise(value: string): number {
  const trimmed = value.trim().replace(/,/g, '')
  if (!trimmed) return 0
  if (!/^\d+(\.\d{0,2})?$/.test(trimmed)) return 0
  const [rupeesPart, paisePart = ''] = trimmed.split('.')
  const rupees = Number(rupeesPart)
  const paise = Number((paisePart + '00').slice(0, 2))
  if (!Number.isFinite(rupees) || !Number.isFinite(paise)) return 0
  return rupees * 100 + paise
}

export function paiseToRupeesInput(paise: number): string {
  if (!paise) return ''
  const sign = paise < 0 ? '-' : ''
  const absolute = Math.abs(Math.trunc(paise))
  const rupees = Math.floor(absolute / 100)
  const remainder = absolute % 100
  return remainder === 0
    ? `${sign}${rupees}`
    : `${sign}${rupees}.${String(remainder).padStart(2, '0')}`
}
