import { useMemo, useState } from 'react'
import { Plus, Search, SearchX, SlidersHorizontal, X, Inbox } from 'lucide-react'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'
import { currentMonth, dayLabel, money, shiftMonth, daysInMonth } from '../lib/format'
import { totals } from '../lib/stats'
import { TransactionRow } from '../components/TransactionRow'
import { EmptyState, Segmented } from '../components/ui/bits'
import type { Transaction, TxType } from '../types'

type Range = 'all' | 'this' | 'last' | '90' | 'custom'
const PAGE = 60

export default function Transactions() {
  const { data, catMap } = useStore()
  const { openAdd, openEdit, requestDelete } = useUI()
  const [q, setQ] = useState('')
  const [type, setType] = useState<'all' | TxType>('all')
  const [cat, setCat] = useState('all')
  const [range, setRange] = useState<Range>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const [start, end] = useMemo((): [string, string] => {
    const cm = currentMonth()
    if (range === 'this') return [`${cm}-01`, `${cm}-31`]
    if (range === 'last') { const lm = shiftMonth(cm, -1); return [`${lm}-01`, `${lm}-${daysInMonth(lm)}`] }
    if (range === '90') { const d = new Date(); d.setDate(d.getDate() - 89); return [d.toLocaleDateString('en-CA'), '9999-12-31'] }
    if (range === 'custom') return [from || '0000-01-01', to || '9999-12-31']
    return ['0000-01-01', '9999-12-31']
  }, [range, from, to])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return data.transactions.filter((t) => {
      if (type !== 'all' && t.type !== type) return false
      if (cat !== 'all' && t.categoryId !== cat) return false
      if (t.date < start || t.date > end) return false
      if (needle) {
        const hay = `${t.description} ${t.notes ?? ''} ${catMap.get(t.categoryId)?.name ?? ''} ${t.paymentMethod} ${(t.amount / 100).toFixed(2)}`.toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [data.transactions, q, type, cat, start, end, catMap])

  const sum = totals(filtered)
  const groups = useMemo(() => {
    const g: { date: string; items: Transaction[]; net: number }[] = []
    for (const t of filtered.slice(0, limit)) {
      let last = g[g.length - 1]
      if (!last || last.date !== t.date) g.push((last = { date: t.date, items: [], net: 0 }))
      last.items.push(t)
      last.net += t.type === 'income' ? t.amount : -t.amount
    }
    return g
  }, [filtered, limit])

  const activeFilters = (type !== 'all' ? 1 : 0) + (cat !== 'all' ? 1 : 0) + (range !== 'all' ? 1 : 0)
  const reset = () => { setQ(''); setType('all'); setCat('all'); setRange('all'); setFrom(''); setTo('') }
  const catOptions = data.categories.filter((c) => type === 'all' || c.type === type)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight">Transactions</h1>
          <p className="text-mute text-sm">{data.transactions.length} recorded in total</p>
        </div>
        <button className="btn-primary hidden sm:inline-flex" onClick={() => openAdd()}><Plus size={18} /> Add</button>
      </div>

      <div className="flex gap-2">
        <label className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} placeholder="Search description, notes, amount…" aria-label="Search transactions" className="field pl-10 pr-9" />
          {q && <button className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center text-mute" aria-label="Clear search" onClick={() => setQ('')}><X size={16} /></button>}
        </label>
        <button className={`btn-ghost relative w-11 px-0 ${showFilters ? 'border-sky text-sky' : ''}`} aria-label="Filters" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal size={18} />
          {activeFilters > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-flame text-[11px] font-semibold text-night grid place-items-center">{activeFilters}</span>}
        </button>
      </div>

      {showFilters && (
        <div className="card p-4 space-y-4 animate-rise">
          <Segmented value={type} onChange={(v) => { setType(v); setCat('all') }} options={[{ value: 'all', label: 'All' }, { value: 'expense', label: 'Expenses' }, { value: 'income', label: 'Income' }]} />
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="f-cat">Category</label>
              <select id="f-cat" className="field" value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="all">All categories</option>
                {catOptions.map((c) => <option key={c.id} value={c.id}>{c.name}{type === 'all' ? ` (${c.type})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="f-range">Date</label>
              <select id="f-range" className="field" value={range} onChange={(e) => setRange(e.target.value as Range)}>
                <option value="all">All time</option><option value="this">This month</option><option value="last">Last month</option>
                <option value="90">Last 90 days</option><option value="custom">Custom range</option>
              </select>
            </div>
          </div>
          {range === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="f-from">From</label><input id="f-from" type="date" className="field" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></div>
              <div><label className="label" htmlFor="f-to">To</label><input id="f-to" type="date" className="field" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></div>
            </div>
          )}
          {activeFilters > 0 && <button className="text-sky text-sm min-h-[44px]" onClick={reset}>Clear all filters</button>}
        </div>
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="card py-2.5 px-2"><div className="text-[11px] text-mute">Out</div><div className="text-sm font-semibold num truncate">{money(sum.expense)}</div></div>
          <div className="card py-2.5 px-2"><div className="text-[11px] text-mute">In</div><div className="text-sm font-semibold num text-gain truncate">{money(sum.income)}</div></div>
          <div className="card py-2.5 px-2"><div className="text-[11px] text-mute">Results</div><div className="text-sm font-semibold num">{filtered.length}</div></div>
        </div>
      )}

      {data.transactions.length === 0 ? (
        <div className="card"><EmptyState icon={Inbox} title="No transactions yet" text="Every rupee you log shows up here. Start with today's spending."
          action={<button className="btn-primary" onClick={() => openAdd()}><Plus size={18} /> Add transaction</button>} /></div>
      ) : filtered.length === 0 ? (
        <div className="card"><EmptyState icon={SearchX} title="No matches" text="Try another search term or loosen your filters."
          action={<button className="btn-ghost" onClick={reset}>Clear search & filters</button>} /></div>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <section key={g.date} className="card p-1.5 sm:p-2">
              <div className="flex items-center justify-between px-3 pt-2 pb-1 text-xs text-mute">
                <span className="font-medium text-slate-300">{dayLabel(g.date)}</span>
                <span className="num">{g.net >= 0 ? '+' : '−'}{money(Math.abs(g.net))}</span>
              </div>
              {g.items.map((t) => <TransactionRow key={t.id} tx={t} category={catMap.get(t.categoryId)} onEdit={openEdit} onDelete={requestDelete} />)}
            </section>
          ))}
          {filtered.length > limit && (
            <button className="btn-ghost w-full" onClick={() => setLimit((l) => l + PAGE)}>Show more ({filtered.length - limit} left)</button>
          )}
        </div>
      )}
    </div>
  )
}
