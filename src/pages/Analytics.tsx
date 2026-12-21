import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, ComposedChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { CalendarDays, ChartPie, Flame, PiggyBank, Scale } from 'lucide-react'
import { useStore } from '../state/store'
import { byCategory, dailySeries, elapsedDays, inMonth, monthlyTrend, totals } from '../lib/stats'
import { currentMonth, money, monthLabel, moneyCompact, pct } from '../lib/format'
import { CategoryDonut } from '../components/CategoryDonut'
import { EmptyState, MonthSwitcher, SectionTitle, Segmented } from '../components/ui/bits'
import { ChartTooltip, axisProps, gridProps } from '../components/ui/charts'
import { CategoryIcon } from '../components/ui/CategoryIcon'

export default function Analytics() {
  const { data, catMap } = useStore()
  const [ym, setYm] = useState(currentMonth())
  const [span, setSpan] = useState<'6' | '12'>('6')

  const a = useMemo(() => {
    const cur = inMonth(data.transactions, ym)
    const t = totals(cur)
    const cats = byCategory(cur, data.categories)
    const days = elapsedDays(ym)
    const daily = dailySeries(data.transactions, ym)
    const trend = monthlyTrend(data.transactions, Number(span), ym).map((m) => ({ ...m, rate: m.income ? Math.round((m.savings / m.income) * 1000) / 10 : 0 }))
    const methods = new Map<string, number>()
    for (const x of cur) if (x.type === 'expense') methods.set(x.paymentMethod, (methods.get(x.paymentMethod) ?? 0) + x.amount)
    const biggest = cur.filter((x) => x.type === 'expense').sort((p, q) => q.amount - p.amount)[0]
    return {
      t, cats, daily, trend, biggest, days,
      avg: days ? t.expense / days : 0,
      rate: t.income ? (t.savings / t.income) * 100 : null,
      methods: [...methods.entries()].map(([name, value]) => ({ name, value })).sort((p, q) => q.value - p.value),
    }
  }, [data, ym, span])

  const top = a.cats[0]
  const topCat = top ? catMap.get(top.id) : undefined
  const empty = a.t.count === 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight">Analytics</h1>
          <p className="text-mute text-sm">How your money moved in {monthLabel(ym)}</p>
        </div>
        <MonthSwitcher value={ym} onChange={setYm} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card p-4 col-span-2 lg:col-span-1 flex items-center gap-3 animate-rise">
          {topCat ? <CategoryIcon category={topCat} size={44} /> : <span className="grid place-items-center w-11 h-11 rounded-xl bg-flame-soft text-flame"><Flame size={20} /></span>}
          <div className="overflow-hidden">
            <div className="text-xs text-mute">Highest spending</div>
            <div className="font-display text-lg font-semibold truncate">{top ? top.name : '—'}</div>
            <div className="text-xs text-mute num">{top ? `${money(top.value)} · ${Math.round(top.share * 100)}% of spend` : 'No expenses'}</div>
          </div>
        </div>
        <Kpi icon={CalendarDays} tone="#4fb3e8" label="Avg daily spend" value={money(Math.round(a.avg))} sub={`over ${a.days} day${a.days === 1 ? '' : 's'}`} />
        <Kpi icon={PiggyBank} tone="#34d399" label="Savings rate" value={a.rate === null ? '—' : pct(a.rate)} sub={a.rate === null ? 'No income logged' : `${money(Math.abs(a.t.savings))} ${a.t.savings >= 0 ? 'saved' : 'overspent'}`} warn={a.rate !== null && a.rate < 0} />
        <Kpi wide icon={Scale} tone="#ff7a1a" label="Income vs expenses" value={a.t.income ? `${Math.round((a.t.expense / a.t.income) * 100)}%` : '—'} sub="of income spent" />
      </div>

      {empty ? (
        <div className="card"><EmptyState icon={ChartPie} title={`No data for ${monthLabel(ym)}`} text="Log transactions for this month to unlock charts and insights." /></div>
      ) : (
        <>
          <section className="card p-4 sm:p-5">
            <SectionTitle title="Daily spending" sub={`Dashed line is your average of ${money(Math.round(a.avg))}/day`} />
            <div className="h-56 -ml-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={a.daily} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" minTickGap={12} />
                  <YAxis {...axisProps} width={48} tickFormatter={moneyCompact} />
                  <Tooltip content={<ChartTooltip labelFormat={(d) => `${d} ${monthLabel(ym, 'short')}`} />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <ReferenceLine y={a.avg} stroke="#ff7a1a" strokeDasharray="4 4" />
                  <Bar dataKey="expense" name="Spent" fill="#4fb3e8" radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid lg:grid-cols-2 gap-5">
            <section className="card p-4 sm:p-5">
              <SectionTitle title="Category breakdown" sub={`${a.cats.length} categories`} />
              <CategoryDonut slices={a.cats} total={a.t.expense} limit={6} />
            </section>
            <section className="card p-4 sm:p-5">
              <SectionTitle title="Top categories" sub="Share of this month's spend" />
              <ul className="space-y-3">
                {a.cats.slice(0, 7).map((c) => (
                  <li key={c.id}>
                    <div className="flex justify-between text-sm mb-1 gap-2"><span className="truncate">{c.name}</span><span className="num font-medium">{money(c.value)}</span></div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(c.value / a.cats[0].value) * 100}%`, background: c.color }} /></div>
                  </li>
                ))}
              </ul>
              {a.biggest && (
                <div className="mt-5 rounded-xl bg-raised px-3 py-2.5 text-sm">
                  <span className="text-mute">Biggest single expense: </span>
                  <span className="font-medium">{a.biggest.description}</span> <span className="num">({money(a.biggest.amount)})</span>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <section className="card p-4 sm:p-5">
        <SectionTitle title="Income vs expenses" sub="Monthly trend"
          right={<Segmented className="w-36" value={span} onChange={setSpan} options={[{ value: '6', label: '6M' }, { value: '12', label: '12M' }]} />} />
        <div className="h-64 -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={a.trend} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.35} /><stop offset="100%" stopColor="#34d399" stopOpacity={0} /></linearGradient>
                <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff7a1a" stopOpacity={0.35} /><stop offset="100%" stopColor="#ff7a1a" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis {...axisProps} width={52} tickFormatter={moneyCompact} />
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#8ea3bd' }} />
              <Area type="monotone" dataKey="income" name="Income" stroke="#34d399" strokeWidth={2.5} fill="url(#gInc)" animationDuration={700} />
              <Area type="monotone" dataKey="expense" name="Expenses" stroke="#ff7a1a" strokeWidth={2.5} fill="url(#gExp)" animationDuration={700} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="card p-4 sm:p-5">
          <SectionTitle title="Savings rate" sub="Share of income kept each month" />
          <div className="h-52 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={a.trend} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={40} tickFormatter={(v) => `${v}%`} />
                <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
                <Tooltip content={({ active, payload, label }) => active && payload?.length ? (
                  <div className="rounded-xl bg-raised border border-line px-3 py-2 text-sm shadow-xl">
                    <div className="text-xs text-mute">{label}</div>
                    <div className="font-medium">{payload[0].value}% saved</div>
                  </div>) : null} />
                <Line type="monotone" dataKey="rate" name="Savings rate" stroke="#4fb3e8" strokeWidth={2.5} dot={{ r: 3.5, fill: '#4fb3e8' }} animationDuration={700} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card p-4 sm:p-5">
          <SectionTitle title="Payment methods" sub="How you paid this month" />
          {a.methods.length ? (
            <ul className="space-y-3">
              {a.methods.map((m) => (
                <li key={m.name}>
                  <div className="flex justify-between text-sm mb-1"><span>{m.name}</span><span className="num font-medium">{money(m.value)} <span className="text-mute text-xs">{Math.round((m.value / a.t.expense) * 100)}%</span></span></div>
                  <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-sky transition-[width] duration-700" style={{ width: `${(m.value / a.methods[0].value) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-mute text-sm">No expenses this month.</p>}
        </section>
      </div>
    </div>
  )
}

function Kpi({ icon: Icon, tone, label, value, sub, warn, wide }: { icon: typeof Flame; tone: string; label: string; value: string; sub: string; warn?: boolean; wide?: boolean }) {
  return (
    <div className={`card p-4 animate-rise ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
      <span className="grid place-items-center w-8 h-8 rounded-lg mb-2" style={{ background: `${tone}22`, color: tone }}><Icon size={16} /></span>
      <div className="text-xs text-mute">{label}</div>
      <div className={`font-display text-xl sm:text-2xl font-semibold num truncate ${warn ? 'text-loss' : ''}`}>{value}</div>
      <div className="text-xs text-mute truncate">{sub}</div>
    </div>
  )
}
