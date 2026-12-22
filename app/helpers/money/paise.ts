export function rupeesToPaise(amount: unknown): number | null {
  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return Math.round(amount * 100)
  }

  if (typeof amount === 'string' && amount.trim() !== '') {
    const parsed = Number(amount)
    if (Number.isFinite(parsed)) {
      return Math.round(parsed * 100)
    }
  }

  return null
}

export function formatPaise(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const absolute = Math.abs(paise)
  const rupees = Math.floor(absolute / 100)
  const remainder = String(absolute % 100).padStart(2, '0')
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${remainder}`
}

export function formatRupeesDecimal(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const absolute = Math.abs(paise)
  const rupees = Math.floor(absolute / 100)
  const remainder = String(absolute % 100).padStart(2, '0')
  return `${sign}${rupees}.${remainder}`
}
