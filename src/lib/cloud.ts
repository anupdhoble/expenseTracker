import { collection, doc, getDocs, onSnapshot, setDoc, deleteDoc, writeBatch, type Firestore } from 'firebase/firestore'
import type { AppData, Budgets, Category, Transaction } from '../types'
import { db } from './firebase'
import { validateData } from './storage'

/*
 * Firestore layout (one tree per user, guarded by firestore.rules):
 *   users/{uid}                      { categories, budgets, version, updatedAt }
 *   users/{uid}/transactions/{txId}  Transaction
 */
const fs = (): Firestore => {
  if (!db) throw new Error('Firebase is not configured')
  return db
}
const userDoc = (uid: string) => doc(fs(), 'users', uid)
const txCol = (uid: string) => collection(fs(), 'users', uid, 'transactions')

export interface CloudSnapshot {
  settings: { exists: boolean; categories: Category[]; budgets: Budgets } | null
  transactions: Transaction[] | null
  pending: boolean
}

export function subscribe(uid: string, onChange: (part: Partial<CloudSnapshot>) => void, onError: (e: Error) => void) {
  const u1 = onSnapshot(userDoc(uid), { includeMetadataChanges: true }, (snap) => {
    const d = snap.data()
    if (!snap.exists() || !d) return onChange({ settings: { exists: false, categories: [], budgets: { monthly: 0, categories: {} } } })
    const res = validateData({ transactions: [], categories: d.categories, budgets: d.budgets }, true)
    if (res.ok) onChange({ settings: { exists: true, categories: res.data.categories, budgets: res.data.budgets } })
  }, onError)
  const u2 = onSnapshot(txCol(uid), { includeMetadataChanges: true }, (snap) => {
    onChange({ transactions: snap.docs.map((x) => ({ ...(x.data() as Transaction), id: x.id })), pending: snap.metadata.hasPendingWrites })
  }, onError)
  return () => { u1(); u2() }
}

// Writes resolve once the server confirms; the local cache updates instantly, so callers don't await.
const fire = (p: Promise<unknown>, onError?: (e: Error) => void) => { p.catch((e) => onError?.(e)) }

export const putTx = (uid: string, tx: Transaction, onError?: (e: Error) => void) => fire(setDoc(doc(txCol(uid), tx.id), tx), onError)
export const removeTx = (uid: string, id: string, onError?: (e: Error) => void) => fire(deleteDoc(doc(txCol(uid), id)), onError)
export const putSettings = (uid: string, categories: Category[], budgets: Budgets, onError?: (e: Error) => void) =>
  fire(setDoc(userDoc(uid), { categories, budgets, version: 1, updatedAt: Date.now() }), onError)

/** Batched writes, chunked under Firestore's 500-operation limit. */
async function commitOps(ops: ((b: ReturnType<typeof writeBatch>) => void)[]) {
  for (let i = 0; i < ops.length; i += 400) {
    const b = writeBatch(fs())
    ops.slice(i, i + 400).forEach((op) => op(b))
    await b.commit()
  }
}

/** Replace the user's whole dataset (import, erase, first-login upload). */
export async function replaceAll(uid: string, data: AppData) {
  const existing = await getDocs(txCol(uid))
  const keep = new Set(data.transactions.map((t) => t.id))
  const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = []
  existing.docs.forEach((d) => { if (!keep.has(d.id)) ops.push((b) => b.delete(d.ref)) })
  data.transactions.forEach((t) => ops.push((b) => b.set(doc(txCol(uid), t.id), t)))
  ops.push((b) => b.set(userDoc(uid), { categories: data.categories, budgets: data.budgets, version: 1, updatedAt: Date.now() }))
  await commitOps(ops)
}

/** Delete a category: move its transactions to the fallback and save settings, atomically per batch. */
export async function deleteCategoryCloud(uid: string, moved: Transaction[], categories: Category[], budgets: Budgets) {
  const ops: ((b: ReturnType<typeof writeBatch>) => void)[] = moved.map((t) => (b) => b.set(doc(txCol(uid), t.id), t))
  ops.push((b) => b.set(userDoc(uid), { categories, budgets, version: 1, updatedAt: Date.now() }))
  await commitOps(ops)
}
