import type { Category, Transaction } from '../types'
import { daysInMonth, monthKey, monthLabel, shiftMonth, todayISO, currentMonth } from './format'

export const inMonth = (txs: Transaction[], ym: string) => txs.filter((t) => monthKey(t.date) === ym)

export function totals(txs: Transaction[]) {
  let income = 0, expense = 0
  for (const t of txs) t.type === 'income' ? (income += t.amount) : (expense += t.amount)
  return { income, expense, savings: income - expense, count: txs.length }
}

export interface CatSlice { id: string; name: string; color: string; value: number; share: number }
export function byCategory(txs: Transaction[], cats: Category[], type: 'expense' | 'income' = 'expense'): CatSlice[] {
  const map = new Map<string, number>()
  for (const t of txs) if (t.type === type) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount)
  const total = [...map.values()].reduce((a, b) => a + b, 0)
  return [...map.entries()]
    .map(([id, value]) => {
      const c = cats.find((x) => x.id === id)
      return { id, name: c?.name ?? 'Unknown', color: c?.color ?? '#94a3b8', value, share: total ? value / total : 0 }
    })
    .sort((a, b) => b.value - a.value)
}

export function dailySeries(txs: Transaction[], ym: string) {
  const n = daysInMonth(ym)
  const out = Array.from({ length: n }, (_, i) => ({ day: i + 1, expense: 0, income: 0 }))
  for (const t of txs) {
    if (monthKey(t.date) !== ym) continue
    const d = Number(t.date.slice(8)) - 1
    out[d][t.type] += t.amount
  }
  return out
}

export function monthlyTrend(txs: Transaction[], months: number, end: string = currentMonth()) {
  const out = []
  for (let i = months - 1; i >= 0; i--) {
    const ym = shiftMonth(end, -i)
    const t = totals(inMonth(txs, ym))
    out.push({ ym, label: monthLabel(ym, 'short'), ...t })
  }
  return out
}

/** Days elapsed in a month for averaging: full month if past, days so far if current. */
export function elapsedDays(ym: string) {
  const now = currentMonth()
  if (ym < now) return daysInMonth(ym)
  if (ym > now) return 0
  return Number(todayISO().slice(8))
}

export const change = (cur: number, prev: number) => (prev === 0 ? (cur === 0 ? 0 : null) : ((cur - prev) / prev) * 100)

export type BudgetLevel = 'ok' | 'warn' | 'over' | 'none'
export const budgetLevel = (spent: number, limit: number): BudgetLevel =>
  !limit ? 'none' : spent > limit ? 'over' : spent >= limit * 0.8 ? 'warn' : 'ok'
