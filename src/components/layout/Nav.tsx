import { ArrowLeftRight, ChartPie, LayoutDashboard, PiggyBank, Plus, Settings2, Wallet, type LucideIcon } from 'lucide-react'
import type { View } from '../../types'
import { useUI } from '../../state/ui'
import { useStore } from '../../state/store'

export const NAV: { view: View; label: string; short: string; icon: LucideIcon }[] = [
  { view: 'dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { view: 'transactions', label: 'Transactions', short: 'Activity', icon: ArrowLeftRight },
  { view: 'budgets', label: 'Budgets', short: 'Budgets', icon: PiggyBank },
  { view: 'analytics', label: 'Analytics', short: 'Insights', icon: ChartPie },
  { view: 'manage', label: 'Categories & data', short: 'Manage', icon: Settings2 },
]

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-gradient-to-br from-sky to-[#2b7fb3] text-night shadow-lg shadow-sky/20">
        <Wallet size={19} strokeWidth={2.4} />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight">Spend<span className="text-sky">Wise</span></span>
    </div>
  )
}

export function Sidebar() {
  const { view, go, openAdd } = useUI()
  const { persisted, mode, sync } = useStore()
  const cloud = mode === 'cloud'
  const dot = cloud ? (sync === 'synced' ? 'bg-gain' : 'bg-warn') : persisted ? 'bg-gain' : 'bg-warn'
  const head = cloud ? (sync === 'synced' ? 'Synced to your account' : sync === 'pending' ? 'Syncing…' : 'Offline') : persisted ? 'Saved on this device' : 'Storage unavailable'
  const body = cloud
    ? sync === 'offline' ? 'Changes are saved here and will sync when you reconnect.' : 'Your data is available on every device you sign in to.'
    : persisted ? 'Your data stays in this browser. Export a backup from Manage.' : 'This browser blocks storage, so changes last only until you close the tab.'
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-line bg-[#0a1422] px-4 py-6">
      <div className="px-2"><Logo /></div>
      <button className="btn-primary mt-8 w-full" onClick={() => openAdd()}><Plus size={18} /> Add transaction</button>
      <nav className="mt-6 space-y-1">
        {NAV.map(({ view: v, label, icon: Icon }) => (
          <a key={v} href={`#${v}`} onClick={(e) => { e.preventDefault(); go(v) }} aria-current={view === v ? 'page' : undefined}
            className={`flex items-center gap-3 h-11 px-3 rounded-xl text-[15px] transition ${view === v ? 'bg-sky-soft text-sky font-medium' : 'text-mute hover:text-white hover:bg-white/[0.04]'}`}>
            <Icon size={19} /> {label}
          </a>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl border border-line bg-surface p-4 text-xs text-mute leading-relaxed">
        <div className="flex items-center gap-2 text-slate-200 font-medium text-sm mb-1">
          <span className={`w-2 h-2 rounded-full ${dot}`} />
          {head}
        </div>
        {body}
      </div>
    </aside>
  )
}

export function BottomNav() {
  const { view, go, openAdd } = useUI()
  const items = NAV
  return (
    <>
      <button onClick={() => openAdd()} aria-label="Add transaction"
        className="lg:hidden fixed right-4 z-40 bottom-[calc(80px+env(safe-area-inset-bottom))] grid place-items-center w-14 h-14 rounded-2xl bg-sky text-night shadow-xl shadow-sky/30 active:scale-95 transition">
        <Plus size={26} strokeWidth={2.4} />
      </button>
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-[#0a1422]/90 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 max-w-lg mx-auto">
          {items.map(({ view: v, short, icon: Icon }) => (
            <a key={v} href={`#${v}`} onClick={(e) => { e.preventDefault(); go(v) }} aria-current={view === v ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 h-16 text-[11px] transition ${view === v ? 'text-sky' : 'text-mute'}`}>
              {view === v && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-sky" />}
              <Icon size={21} strokeWidth={view === v ? 2.3 : 1.9} />
              {short}
            </a>
          ))}
        </div>
      </nav>
    </>
  )
}
