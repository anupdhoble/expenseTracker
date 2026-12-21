const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const inr0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

/** Format paise as ₹1,23,456.78 */
export const money = (paise: number) => inr.format(paise / 100)
/** Format paise without decimals when whole: ₹1,23,456 */
export const moneyShort = (paise: number) => (paise % 100 === 0 ? inr0.format(paise / 100) : money(paise))

/** Compact label for chart axes: ₹1.2L, ₹45K */
export function moneyCompact(paise: number): string {
  const r = Math.abs(paise / 100)
  const sign = paise < 0 ? '-' : ''
  if (r >= 1e7) return `${sign}₹${+(r / 1e7).toFixed(1)}Cr`
  if (r >= 1e5) return `${sign}₹${+(r / 1e5).toFixed(1)}L`
  if (r >= 1e3) return `${sign}₹${+(r / 1e3).toFixed(1)}K`
  return `${sign}₹${Math.round(r)}`
}

export const AMOUNT_RE = /^\d{1,9}(\.\d{1,2})?$/
export const MAX_AMOUNT = 10_00_00_000_00 // ₹10 crore in paise

/** Parse a user-entered rupee string into integer paise without float error. Returns null if invalid. */
export function parseAmount(input: string): number | null {
  const s = input.trim().replace(/,/g, '')
  if (!AMOUNT_RE.test(s)) return null
  const [whole, frac = ''] = s.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}

export const paiseToInput = (p: number) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2))

const pad = (n: number) => String(n).padStart(2, '0')
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISODate(new Date())
/** Parse YYYY-MM-DD as a local date (not UTC). */
export function parseISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const isValidISO = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && toISODate(parseISO(s)) === s

export const monthKey = (iso: string) => iso.slice(0, 7)
export const currentMonth = () => monthKey(todayISO())
export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
export const daysInMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}
export const monthLabel = (ym: string, style: 'long' | 'short' = 'long') => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' })
}
export function dayLabel(iso: string): string {
  const today = todayISO()
  const y = new Date(); y.setDate(y.getDate() - 1)
  if (iso === today) return 'Today'
  if (iso === toISODate(y)) return 'Yesterday'
  return parseISO(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
export const shortDate = (iso: string) => parseISO(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export const pct = (n: number) => `${n >= 0 ? '' : '-'}${Math.abs(n).toFixed(Math.abs(n) < 10 ? 1 : 0)}%`

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
