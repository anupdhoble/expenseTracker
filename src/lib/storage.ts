import type { AppData, Category, Transaction } from '../types'
import { PAYMENT_METHODS } from '../types'
import { isValidISO } from './format'
import { DEFAULT_CATEGORIES } from './categories'

export const emptyData = (): AppData => ({
  version: 1,
  transactions: [],
  categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
  budgets: { monthly: 0, categories: {} },
})

// Budgets that earlier versions seeded alongside sample transactions
const OLD_SAMPLE_BUDGETS = { monthly: 55000_00, categories: { food: 6000_00, groceries: 9000_00, transport: 3500_00, shopping: 5000_00, entertainment: 2000_00, subscriptions: 1200_00, bills: 4000_00 } as Record<string, number> }

/** Strip sample entries saved by earlier versions (ids `demo-*`), keeping the user's own data. */
function stripSampleData(d: AppData): AppData {
  if (!d.transactions.some((t) => t.id.startsWith('demo-'))) return d
  const b = d.budgets
  const sameBudgets = b.monthly === OLD_SAMPLE_BUDGETS.monthly &&
    Object.keys(b.categories).length === Object.keys(OLD_SAMPLE_BUDGETS.categories).length &&
    Object.entries(b.categories).every(([k, v]) => OLD_SAMPLE_BUDGETS.categories[k] === v)
  return { ...d, transactions: d.transactions.filter((t) => !t.id.startsWith('demo-')), budgets: sameBudgets ? { monthly: 0, categories: {} } : b }
}

export const STORAGE_KEY = 'spendwise:data:v1'

export function loadData(): AppData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const res = validateData(JSON.parse(raw))
    return res.ok ? stripSampleData(res.data) : null
  } catch {
    return null
  }
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Validate untrusted data (import or storage) into AppData. */
export function validateData(input: unknown, lenient = false): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!isObj(input)) return { ok: false, error: 'File is not a SpendWise backup.' }
  const { transactions, categories, budgets } = input
  if (!Array.isArray(transactions) || !Array.isArray(categories)) return { ok: false, error: 'Missing transactions or categories.' }

  const cats: Category[] = []
  for (const c of categories) {
    if (!isObj(c) || typeof c.id !== 'string' || typeof c.name !== 'string' || (c.type !== 'expense' && c.type !== 'income')) {
      if (lenient) continue
      return { ok: false, error: 'A category entry is malformed.' }
    }
    cats.push({ id: c.id, name: c.name.slice(0, 40), type: c.type, color: typeof c.color === 'string' && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#94a3b8', icon: (typeof c.icon === 'string' ? c.icon : 'dots') as Category['icon'], custom: !!c.custom })
  }
  const catIds = new Set(cats.map((c) => c.id))

  const txs: Transaction[] = []
  for (const t of transactions) {
    if (!isObj(t)) { if (lenient) continue; return { ok: false, error: 'A transaction entry is malformed.' } }
    const amount = Number(t.amount)
    if (typeof t.id !== 'string' || (t.type !== 'expense' && t.type !== 'income') || !Number.isInteger(amount) || amount <= 0 ||
        typeof t.date !== 'string' || !isValidISO(t.date) || typeof t.categoryId !== 'string' || !catIds.has(t.categoryId)) {
      if (lenient) continue
      return { ok: false, error: `Transaction "${String(t.description ?? t.id).slice(0, 30)}" is invalid.` }
    }
    txs.push({
      id: t.id, type: t.type, amount, date: t.date, categoryId: t.categoryId,
      paymentMethod: (PAYMENT_METHODS as readonly string[]).includes(String(t.paymentMethod)) ? (t.paymentMethod as Transaction['paymentMethod']) : 'UPI',
      description: String(t.description ?? '').slice(0, 80),
      notes: t.notes ? String(t.notes).slice(0, 300) : undefined,
      createdAt: Number(t.createdAt) || Date.now(), updatedAt: Number(t.updatedAt) || Date.now(),
    })
  }

  const b = isObj(budgets) ? budgets : {}
  const catBudgets: Record<string, number> = {}
  if (isObj(b.categories)) for (const [k, v] of Object.entries(b.categories)) if (catIds.has(k) && Number.isInteger(v) && (v as number) > 0) catBudgets[k] = v as number
  const monthly = Number.isInteger(b.monthly) && (b.monthly as number) > 0 ? (b.monthly as number) : 0

  return { ok: true, data: { version: 1, transactions: txs, categories: cats, budgets: { monthly, categories: catBudgets } } }
}
