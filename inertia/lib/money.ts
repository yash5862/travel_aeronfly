export function formatRupeeFromPaise(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const absolute = Math.abs(paise)
  const rupees = Math.floor(absolute / 100)
  const remainder = String(absolute % 100).padStart(2, '0')
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${remainder}`
}
