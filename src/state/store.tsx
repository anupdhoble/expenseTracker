import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { AppData, Budgets, Category, Transaction, TxInput } from '../types'
import { emptyData, loadData, saveData } from '../lib/storage'
import { FALLBACK_ID } from '../lib/categories'
import { uid } from '../lib/format'

type Action =
  | { type: 'add'; tx: Transaction }
  | { type: 'update'; id: string; input: TxInput }
  | { type: 'delete'; id: string }
  | { type: 'budgets'; budgets: Budgets }
  | { type: 'addCategory'; category: Category }
  | { type: 'updateCategory'; category: Category }
  | { type: 'deleteCategory'; id: string }
  | { type: 'replace'; data: AppData }

const sortTx = (a: Transaction, b: Transaction) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt)

function reducer(s: AppData, a: Action): AppData {
  switch (a.type) {
    case 'add':
      return { ...s, transactions: [a.tx, ...s.transactions].sort(sortTx) }
    case 'update':
      return { ...s, transactions: s.transactions.map((t) => (t.id === a.id ? { ...t, ...a.input, updatedAt: Date.now() } : t)).sort(sortTx) }
    case 'delete':
      return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) }
    case 'budgets':
      return { ...s, budgets: a.budgets }
    case 'addCategory':
      return { ...s, categories: [...s.categories, a.category] }
    case 'updateCategory':
      return { ...s, categories: s.categories.map((c) => (c.id === a.category.id ? a.category : c)) }
    case 'deleteCategory': {
      const cat = s.categories.find((c) => c.id === a.id)
      if (!cat || !cat.custom) return s
      const fallback = FALLBACK_ID[cat.type]
      const { [a.id]: _removed, ...rest } = s.budgets.categories
      void _removed
      return {
        ...s,
        categories: s.categories.filter((c) => c.id !== a.id),
        transactions: s.transactions.map((t) => (t.categoryId === a.id ? { ...t, categoryId: fallback } : t)),
        budgets: { ...s.budgets, categories: rest },
      }
    }
    case 'replace':
      return { ...a.data, transactions: [...a.data.transactions].sort(sortTx) }
  }
}

interface Store {
  data: AppData
  ready: boolean
  persisted: boolean
  catMap: Map<string, Category>
  addTx: (input: TxInput) => { ok: true } | { ok: false; error: string }
  updateTx: (id: string, input: TxInput) => void
  deleteTx: (id: string) => Transaction | undefined
  restoreTx: (tx: Transaction) => void
  setBudgets: (b: Budgets) => void
  addCategory: (c: Omit<Category, 'id' | 'custom'>) => void
  updateCategory: (c: Category) => void
  deleteCategory: (id: string) => void
  replaceAll: (d: AppData) => void
  clearAll: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => loadData() ?? emptyData())
  const [ready, setReady] = useState(false)
  const [persisted, setPersisted] = useState(true)
  const lastAdd = useRef<{ key: string; at: number } | null>(null)

  useEffect(() => {
    // brief skeleton so the first paint feels deliberate rather than jumpy
    const t = setTimeout(() => setReady(true), 450)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    setPersisted(saveData(data))
  }, [data])

  const catMap = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])

  const addTx = useCallback((input: TxInput): { ok: true } | { ok: false; error: string } => {
    // Guard against double-taps / repeated submits of an identical entry
    const key = [input.type, input.amount, input.categoryId, input.date, input.description.trim().toLowerCase()].join('|')
    const now = Date.now()
    if (lastAdd.current && lastAdd.current.key === key && now - lastAdd.current.at < 4000)
      return { ok: false, error: 'This looks like a duplicate of the transaction you just added.' }
    lastAdd.current = { key, at: now }
    dispatch({ type: 'add', tx: { ...input, id: uid(), createdAt: now, updatedAt: now } })
    return { ok: true }
  }, [])

  const value: Store = {
    data, ready, persisted, catMap, addTx,
    updateTx: (id, input) => dispatch({ type: 'update', id, input }),
    deleteTx: (id) => {
      const tx = data.transactions.find((t) => t.id === id)
      dispatch({ type: 'delete', id })
      return tx
    },
    restoreTx: (tx) => dispatch({ type: 'add', tx }),
    setBudgets: (budgets) => dispatch({ type: 'budgets', budgets }),
    addCategory: (c) => dispatch({ type: 'addCategory', category: { ...c, id: `c-${uid()}`, custom: true } }),
    updateCategory: (category) => dispatch({ type: 'updateCategory', category }),
    deleteCategory: (id) => dispatch({ type: 'deleteCategory', id }),
    replaceAll: (d) => dispatch({ type: 'replace', data: d }),
    clearAll: () => dispatch({ type: 'replace', data: emptyData() }),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
