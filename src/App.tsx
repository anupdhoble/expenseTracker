import { useCallback, useEffect, useState } from 'react'
import type { Transaction, TxType, View } from './types'
import { StoreProvider, useStore } from './state/store'
import { ToastProvider, useToast } from './state/toast'
import { UICtx } from './state/ui'
import { BottomNav, Logo, NAV, Sidebar } from './components/layout/Nav'
import { TransactionForm } from './components/TransactionForm'
import { ConfirmDialog } from './components/ui/Modal'
import { PageSkeleton } from './components/ui/bits'
import { Modal } from './components/ui/Modal'
import { AuthProvider, useAuth } from './state/auth'
import SignIn from './pages/SignIn'
import { Wallet } from 'lucide-react'
import { money } from './lib/format'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budgets from './pages/Budgets'
import Analytics from './pages/Analytics'
import Manage from './pages/Manage'

const VIEWS = NAV.map((n) => n.view)
const viewFromHash = (): View => {
  const h = location.hash.slice(1) as View
  return VIEWS.includes(h) ? h : 'dashboard'
}

function Shell() {
  const { ready, deleteTx, restoreTx, setupOffer, acceptSetup } = useStore()
  const toast = useToast()
  const [view, setView] = useState<View>(viewFromHash)
  const [form, setForm] = useState<{ open: boolean; editing: Transaction | null; type: TxType }>({ open: false, editing: null, type: 'expense' })
  const [toDelete, setToDelete] = useState<Transaction | null>(null)

  useEffect(() => {
    const on = () => setView(viewFromHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const go = useCallback((v: View) => {
    setView(v)
    try { history.replaceState(null, '', `#${v}`) } catch { /* sandboxed frames may refuse */ }
    window.scrollTo({ top: 0 })
  }, [])

  const closeForm = useCallback(() => setForm((f) => ({ ...f, open: false })), [])
  const ui = {
    view, go,
    openAdd: (type: TxType = 'expense') => setForm({ open: true, editing: null, type }),
    openEdit: (tx: Transaction) => setForm({ open: true, editing: tx, type: tx.type }),
    requestDelete: (tx: Transaction) => setToDelete(tx),
  }
  const title = NAV.find((n) => n.view === view)!.label
  const Page = { dashboard: Dashboard, transactions: Transactions, budgets: Budgets, analytics: Analytics, manage: Manage }[view]

  return (
    <UICtx.Provider value={ui}>
      <Sidebar />
      <div className="lg:pl-64">
        <header className="lg:hidden sticky top-0 z-20 bg-night/85 backdrop-blur-xl border-b border-line pt-[env(safe-area-inset-top)]">
          <div className="flex items-center justify-between h-14 px-4"><Logo /><span className="text-sm text-mute">{title}</span></div>
        </header>
        <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10 pt-5 lg:pt-10 pb-[calc(110px+env(safe-area-inset-bottom))] lg:pb-12">
          {ready ? <div key={view} className="animate-rise"><Page /></div> : <PageSkeleton />}
        </main>
      </div>
      <BottomNav />
      <TransactionForm open={form.open} editing={form.editing} defaultType={form.type} onClose={closeForm} />
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} danger confirmLabel="Delete" title="Delete transaction?"
        message={toDelete && <>“{toDelete.description}” for {money(toDelete.amount)} will be removed. You can undo right after.</>}
        onConfirm={() => {
          if (!toDelete) return
          const tx = deleteTx(toDelete.id)
          if (tx) toast('Transaction deleted', { action: { label: 'Undo', run: () => restoreTx(tx) } })
        }} />
      <Modal open={!!setupOffer} onClose={() => acceptSetup(false)} title="Bring your data along?" size="sm"
        footer={<div className="flex gap-3"><button className="btn-ghost flex-1" onClick={() => acceptSetup(false)}>Start fresh</button><button className="btn-primary flex-1" onClick={() => acceptSetup(true)}>Upload</button></div>}>
        <p className="text-slate-300 text-[15px] leading-relaxed">
          This browser has {setupOffer?.transactions.length} transactions saved from before you signed in. Upload them to your account so they sync to all your devices?
        </p>
      </Modal>
    </UICtx.Provider>
  )
}

function Gate() {
  const { enabled, loading, user } = useAuth()
  if (enabled && loading) {
    return (
      <div className="min-h-dvh grid place-items-center" aria-busy="true">
        <span className="grid place-items-center w-14 h-14 rounded-2xl bg-sky text-night animate-pulse"><Wallet size={26} /></span>
      </div>
    )
  }
  if (enabled && !user) return <SignIn />
  return (
    <StoreProvider key={user?.uid ?? 'local'} uid={user?.uid ?? null}>
      <Shell />
    </StoreProvider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  )
}
