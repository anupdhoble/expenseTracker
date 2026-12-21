import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, CircleAlert, Hash, Inbox, PiggyBank, Plus, TriangleAlert, Wallet } from 'lucide-react'
import { useStore } from '../state/store'
import { useUI } from '../state/ui'
import { budgetLevel, byCategory, change, inMonth, monthlyTrend, totals } from '../lib/stats'
import { currentMonth, money, monthLabel, moneyCompact, shiftMonth } from '../lib/format'
import { StatCard } from '../components/StatCard'
import { CategoryDonut } from '../components/CategoryDonut'
import { TransactionRow } from '../components/TransactionRow'
import { EmptyState, MonthSwitcher, ProgressBar, SectionTitle } from '../components/ui/bits'
import { ChartTooltip, axisProps, gridProps } from '../components/ui/charts'

export default function Dashboard() {
  const { data, catMap } = useStore()
  const { openAdd, openEdit, go } = useUI()
  const [ym, setYm] = useState(currentMonth())

  const s = useMemo(() => {
    const cur = inMonth(data.transactions, ym)
    const prev = inMonth(data.transactions, shiftMonth(ym, -1))
    const t = totals(cur), p = totals(prev)
    const cats = byCategory(cur, data.categories)
    const alerts = data.categories
      .filter((c) => data.budgets.categories[c.id])
      .map((c) => {
        const spent = cats.find((x) => x.id === c.id)?.value ?? 0
        const limit = data.budgets.categories[c.id]
        return { c, spent, limit, level: budgetLevel(spent, limit) }
      })
      .filter((a) => a.level === 'warn' || a.level === 'over')
      .sort((a, b) => b.spent / b.limit - a.spent / a.limit)
    return { t, p, cats, alerts, trend: monthlyTrend(data.transactions, 6, ym), recent: cur.slice(0, 6) }
  }, [data, ym])

  const limit = data.budgets.monthly
  const remaining = limit - s.t.expense
  const used = limit ? s.t.expense / limit : 0
  const level = budgetLevel(s.t.expense, limit)
  const isNow = ym === currentMonth()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight">
            {isNow ? 'This month' : monthLabel(ym)}
          </h1>
          <p className="text-mute text-sm">{isNow ? `Overview for ${monthLabel(ym)}` : 'Monthly overview'}</p>
        </div>
        <MonthSwitcher value={ym} onChange={setYm} />
      </div>

      {/* Hero: remaining budget */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[#123a5c] via-[#0f2742] to-[#0d1d33] p-5 sm:p-7 animate-rise">
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-sky/20 blur-3xl" />
        <div className="absolute right-6 bottom-0 w-40 h-40 rounded-full bg-flame/10 blur-3xl" />
        <div className="relative grid md:grid-cols-[minmax(0,1fr)_auto] gap-5 items-end">
          <div>
            <div className="text-sm text-sky/90 font-medium flex items-center gap-2"><Wallet size={16} /> Remaining budget</div>
            {limit ? (
              <>
                <div className={`font-display text-[40px] sm:text-5xl font-semibold leading-[1.05] mt-2 num ${remaining < 0 ? 'text-loss' : ''}`}>
                  {remaining < 0 ? '−' : ''}{money(Math.abs(remaining))}
                </div>
                <p className="text-slate-300 text-sm mt-1">
                  {remaining < 0 ? 'over your ' : 'left of your '}{money(limit)} monthly limit
                </p>
                <ProgressBar value={used} level={level} className="mt-4 h-2.5 max-w-xl" />
                <div className="flex justify-between max-w-xl text-xs text-mute mt-1.5 num">
                  <span>{money(s.t.expense)} spent</span><span>{Math.round(used * 100)}% used</span>
                </div>
              </>
            ) : (
              <>
                <div className="font-display text-4xl font-semibold mt-2">No limit set</div>
                <button className="mt-3 text-sky text-sm font-medium inline-flex items-center gap-1 min-h-[44px]" onClick={() => go('budgets')}>Set a monthly budget <ChevronRight size={16} /></button>
              </>
            )}
          </div>
          <div className="flex gap-2 md:flex-col md:w-40">
            <button className="btn-primary flex-1 md:flex-none" onClick={() => openAdd("expense")}><Plus size={18} /> Expense</button>
            <button className="btn-ghost flex-1 md:flex-none bg-white/[0.06]" onClick={() => openAdd('income')}><Plus size={18} /> Income</button>
          </div>
        </div>
        {(level === 'warn' || level === 'over') && (
          <div className={`relative mt-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${level === 'over' ? 'bg-loss-soft text-loss' : 'bg-warn-soft text-warn'}`} role="alert">
            {level === 'over' ? <CircleAlert size={18} className="shrink-0 mt-px" /> : <TriangleAlert size={18} className="shrink-0 mt-px" />}
            {level === 'over' ? `You've overspent your monthly budget by ${money(-remaining)}.` : `Heads up: you've used ${Math.round(used * 100)}% of this month's budget.`}
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Expenses" value={money(s.t.expense)} icon={ArrowUpRight} tone="#ff7a1a" delta={change(s.t.expense, s.p.expense)} goodWhenUp={false} delay={40} />
        <StatCard label="Income" value={money(s.t.income)} icon={ArrowDownLeft} tone="#34d399" delta={change(s.t.income, s.p.income)} delay={80} />
        <StatCard label="Savings" value={`${s.t.savings < 0 ? '−' : ''}${money(Math.abs(s.t.savings))}`} icon={PiggyBank} tone="#4fb3e8" delta={change(s.t.savings, s.p.savings)} delay={120} />
        <StatCard label="Transactions" value={String(s.t.count)} icon={Hash} tone="#a78bfa" sub={`${s.p.count} last month`} delay={160} />
      </div>

      {s.alerts.length > 0 && (
        <section className="card p-4 animate-rise">
          <SectionTitle title="Budget alerts" right={<button className="text-sky text-sm min-h-[44px] px-1" onClick={() => go('budgets')}>Manage</button>} />
          <ul className="space-y-3">
            {s.alerts.map(({ c, spent, limit, level }) => (
              <li key={c.id}>
                <div className="flex items-center justify-between text-sm mb-1.5 gap-2">
                  <span className="flex items-center gap-2 truncate">
                    {level === 'over' ? <CircleAlert size={16} className="text-loss shrink-0" /> : <TriangleAlert size={16} className="text-warn shrink-0" />}
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className={`num text-xs ${level === 'over' ? 'text-loss' : 'text-warn'}`}>
                    {level === 'over' ? `Over by ${money(spent - limit)}` : `${Math.round((spent / limit) * 100)}% used`}
                  </span>
                </div>
                <ProgressBar value={spent / limit} level={level} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid lg:grid-cols-5 gap-5">
        <section className="card p-4 sm:p-5 lg:col-span-3">
          <SectionTitle title="Monthly spending" sub="Last 6 months" />
          <div className="h-60 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.trend} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={52} tickFormatter={moneyCompact} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="expense" name="Spent" radius={[8, 8, 4, 4]} maxBarSize={44} animationDuration={700}>
                  {s.trend.map((d) => <Cell key={d.ym} fill={d.ym === ym ? '#ff7a1a' : '#4fb3e8'} fillOpacity={d.ym === ym ? 1 : 0.55} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card p-4 sm:p-5 lg:col-span-2">
          <SectionTitle title="Where it went" sub="By category" />
          {s.cats.length ? <CategoryDonut slices={s.cats} total={s.t.expense} limit={5} stacked /> :
            <EmptyState icon={Inbox} title="No spending yet" text="Expenses you add this month will be broken down here." />}
        </section>
      </div>

      <section className="card p-2 sm:p-3">
        <div className="px-2 pt-2"><SectionTitle title="Recent transactions"
          right={s.recent.length ? <button className="text-sky text-sm min-h-[44px] px-1 inline-flex items-center" onClick={() => go('transactions')}>See all <ChevronRight size={16} /></button> : undefined} /></div>
        {s.recent.length ? (
          <div>{s.recent.map((t) => <TransactionRow key={t.id} tx={t} category={catMap.get(t.categoryId)} onEdit={openEdit} showDate={t.date.slice(8) + ' ' + monthLabel(ym, 'short')} />)}</div>
        ) : (
          <EmptyState icon={Inbox} title="Nothing logged this month" text="Add your first expense or income to start tracking."
            action={<button className="btn-primary" onClick={() => openAdd()}><Plus size={18} /> Add transaction</button>} />
        )}
      </section>
    </div>
  )
}
