import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { AppData, Budgets, Category, Transaction, TxInput } from '../types'
import { emptyData, loadData, saveData, validateData } from '../lib/storage'
import { FALLBACK_ID } from '../lib/categories'
import { uid as newId } from '../lib/format'
import * as cloud from '../lib/cloud'
import { useToast } from './toast'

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
      return { ...s, transactions: [a.tx, ...s.transactions.filter((t) => t.id !== a.tx.id)].sort(sortTx) }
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
      const rest = { ...s.budgets.categories }
      delete rest[a.id]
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

export type Mode = 'local' | 'cloud'
export type Sync = 'synced' | 'pending' | 'offline'

interface Store {
  data: AppData
  ready: boolean
  mode: Mode
  persisted: boolean
  sync: Sync
  /** Cloud only: account has no data yet and this device has local data to offer */
  setupOffer: AppData | null
  acceptSetup: (upload: boolean) => Promise<void>
  catMap: Map<string, Category>
  addTx: (input: TxInput) => { ok: true } | { ok: false; error: string }
  updateTx: (id: string, input: TxInput) => void
  deleteTx: (id: string) => Transaction | undefined
  restoreTx: (tx: Transaction) => void
  setBudgets: (b: Budgets) => void
  addCategory: (c: Omit<Category, 'id' | 'custom'>) => void
  updateCategory: (c: Category) => void
  deleteCategory: (id: string) => void
  replaceAll: (d: AppData) => Promise<void>
  clearAll: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children, uid }: { children: ReactNode; uid: string | null }) {
  const mode: Mode = uid ? 'cloud' : 'local'
  const toast = useToast()
  const [data, dispatch] = useReducer(reducer, undefined, () => (uid ? emptyData() : loadData() ?? emptyData()))
  const [ready, setReady] = useState(false)
  const [persisted, setPersisted] = useState(true)
  const [sync, setSync] = useState<Sync>('synced')
  const [setupOffer, setSetupOffer] = useState<AppData | null>(null)
  const lastAdd = useRef<{ key: string; at: number } | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  const onCloudError = useCallback((e: Error) => {
    console.warn('Cloud sync error', e)
    toast("Couldn't save to your account. Check your connection.", { kind: 'error' })
  }, [toast])

  // Local mode: brief skeleton, then persist every change to LocalStorage
  useEffect(() => {
    if (mode !== 'local') return
    const t = setTimeout(() => setReady(true), 450)
    return () => clearTimeout(t)
  }, [mode])
  useEffect(() => {
    if (mode === 'local') setPersisted(saveData(data))
  }, [data, mode])

  // Cloud mode: live subscription; Firestore's cache gives instant, offline-capable reads
  useEffect(() => {
    if (!uid) return
    let settings: cloud.CloudSnapshot['settings'] = null
    let txs: Transaction[] | null = null
    let offered = false
    const apply = () => {
      if (!settings || !txs) return
      if (!settings.exists) {
        if (offered) return
        offered = true
        const local = loadData()
        if (local && local.transactions.length) setSetupOffer(local)
        else cloud.putSettings(uid, emptyData().categories, emptyData().budgets, onCloudError)
        return
      }
      const res = validateData({ transactions: txs, categories: settings.categories, budgets: settings.budgets }, true)
      if (res.ok) dispatch({ type: 'replace', data: res.data })
      setReady(true)
    }
    const unsub = cloud.subscribe(uid, (part) => {
      if (part.settings) settings = part.settings
      if (part.transactions) txs = part.transactions
      if (part.pending !== undefined) setSync(part.pending ? 'pending' : navigator.onLine ? 'synced' : 'offline')
      apply()
    }, (e) => { console.warn(e); toast("Couldn't load your data. Pull to refresh or sign in again.", { kind: 'error' }) })
    const net = () => setSync((s) => (!navigator.onLine ? 'offline' : s === 'offline' ? 'synced' : s))
    addEventListener('online', net); addEventListener('offline', net)
    return () => { unsub(); removeEventListener('online', net); removeEventListener('offline', net) }
  }, [uid, onCloudError, toast])

  const catMap = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])

  /** Apply an action locally (instant UI) and mirror it to the cloud when signed in. */
  const run = (a: Action, mirror?: (next: AppData) => void) => {
    dispatch(a)
    if (uid && mirror) mirror(reducer(dataRef.current, a))
  }

  const addTx = (input: TxInput): { ok: true } | { ok: false; error: string } => {
    // Guard against double-taps / repeated submits of an identical entry
    const key = [input.type, input.amount, input.categoryId, input.date, input.description.trim().toLowerCase()].join('|')
    const now = Date.now()
    if (lastAdd.current && lastAdd.current.key === key && now - lastAdd.current.at < 4000)
      return { ok: false, error: 'This looks like a duplicate of the transaction you just added.' }
    lastAdd.current = { key, at: now }
    const tx: Transaction = { ...input, id: newId(), createdAt: now, updatedAt: now }
    run({ type: 'add', tx }, () => cloud.putTx(uid!, tx, onCloudError))
    return { ok: true }
  }

  const settingsMirror = (next: AppData) => cloud.putSettings(uid!, next.categories, next.budgets, onCloudError)

  const value: Store = {
    data, ready, mode, persisted, sync, setupOffer, catMap, addTx,
    acceptSetup: async (upload) => {
      if (!uid) return
      const payload = upload && setupOffer ? setupOffer : emptyData()
      setSetupOffer(null)
      try {
        await cloud.replaceAll(uid, payload)
        if (upload) toast(`Uploaded ${payload.transactions.length} transactions to your account`)
      } catch (e) { onCloudError(e as Error) }
    },
    updateTx: (id, input) => run({ type: 'update', id, input }, (next) => {
      const tx = next.transactions.find((t) => t.id === id)
      if (tx) cloud.putTx(uid!, tx, onCloudError)
    }),
    deleteTx: (id) => {
      const tx = dataRef.current.transactions.find((t) => t.id === id)
      run({ type: 'delete', id }, () => cloud.removeTx(uid!, id, onCloudError))
      return tx
    },
    restoreTx: (tx) => run({ type: 'add', tx }, () => cloud.putTx(uid!, tx, onCloudError)),
    setBudgets: (budgets) => run({ type: 'budgets', budgets }, settingsMirror),
    addCategory: (c) => run({ type: 'addCategory', category: { ...c, id: `c-${newId()}`, custom: true } }, settingsMirror),
    updateCategory: (category) => run({ type: 'updateCategory', category }, settingsMirror),
    deleteCategory: (id) => run({ type: 'deleteCategory', id }, (next) => {
      const moved = next.transactions.filter((t) => dataRef.current.transactions.find((o) => o.id === t.id)?.categoryId === id)
      cloud.deleteCategoryCloud(uid!, moved, next.categories, next.budgets).catch(onCloudError)
    }),
    replaceAll: async (d) => {
      dispatch({ type: 'replace', data: d })
      if (uid) await cloud.replaceAll(uid, d)
    },
    clearAll: async () => {
      dispatch({ type: 'replace', data: emptyData() })
      if (uid) await cloud.replaceAll(uid, emptyData())
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
