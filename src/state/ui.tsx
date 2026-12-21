import { createContext, useContext } from 'react'
import type { Transaction, TxType, View } from '../types'

export interface UI {
  view: View
  go: (v: View) => void
  openAdd: (type?: TxType) => void
  openEdit: (tx: Transaction) => void
  requestDelete: (tx: Transaction) => void
}
export const UICtx = createContext<UI | null>(null)
export function useUI() {
  const u = useContext(UICtx)
  if (!u) throw new Error('useUI outside provider')
  return u
}
