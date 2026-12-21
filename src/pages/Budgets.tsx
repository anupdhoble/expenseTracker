import { useMemo, useState } from 'react'
import { CircleAlert, Pencil, Plus, Target, TriangleAlert, CircleCheck } from 'lucide-react'
import { useStore } from '../state/store'
import { useToast } from '../state/toast'
import { budgetLevel, byCategory, inMonth, totals, type BudgetLevel } from '../lib/stats'
import { MAX_AMOUNT, currentMonth, daysInMonth, money, monthLabel, paiseToInput, parseAmount, todayISO } from '../lib/format'
import { Modal } from '../components/ui/Modal'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { ProgressBar, SectionTitle } from '../components/ui/bits'

const levelText: Record<BudgetLevel, string> = { ok: 'On track', warn: 'Nearing limit', over: 'Over budget', none: '' }
const levelClass: Record<BudgetLevel, string> = { ok: 'text-gain', warn: 'text-warn', over: 'text-loss', none: 'text-mute' }

export default function Budgets() {
  const { data, setBudgets } = useStore()
  const toast = useToast()
  const ym = currentMonth()
  const [edit, setEdit] = useState<{ id: string | 'monthly'; name: string } | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const { t, cats } = useMemo(() => {
    const cur = inMonth(data.transactions, ym)
    return { t: totals(cur), cats: byCategory(cur, data.categories) }
  }, [data, ym])

  const expenseCats = data.categories.filter((c) => c.type === 'expense')
  const rows = expenseCats.map((c) => {
    const spent = cats.find((x) => x.id === c.id)?.value ?? 0
    const limit = data.budgets.categories[c.id] ?? 0
    return { c, spent, limit, level: budgetLevel(spent, limit) }
  })
  const budgeted = rows.filter((r) => r.limit).sort((a, b) => b.spent / b.limit - a.spent / a.limit)
  const unbudgeted = rows.filter((r) => !r.limit)
  const catTotal = budgeted.reduce((a, r) => a + r.limit, 0)

  const limit = data.budgets.monthly
  const level = budgetLevel(t.expense, limit)
  const day = Number(todayISO().slice(8))
  const dim = daysInMonth(ym)
  const pace = limit ? (limit / dim) * day : 0
  const daysLeft = dim - day + 1
  const perDay = limit && t.expense < limit ? (limit - t.expense) / daysLeft : 0

  function open(id: string | 'monthly', name: string) {
    const cur = id === 'monthly' ? limit : data.budgets.categories[id] ?? 0
    setValue(cur ? paiseToInput(cur) : '')
    setError('')
    setEdit({ id, name })
  }
  function save(remove = false) {
    if (!edit) return
    let p = 0
    if (!remove) {
      const parsed = parseAmount(value)
      if (parsed === null || parsed <= 0) return setError('Enter a positive amount with up to 2 decimals')
      if (parsed > MAX_AMOUNT) return setError(`Budget can't exceed ${money(MAX_AMOUNT)}`)
      p = parsed
    }
    if (edit.id === 'monthly') setBudgets({ ...data.budgets, monthly: p })
    else {
      const categories = { ...data.budgets.categories }
      if (p) categories[edit.id] = p
      else delete categories[edit.id]
      setBudgets({ ...data.budgets, categories })
    }
    toast(remove ? `${edit.name} budget removed` : `${edit.name} budget set to ${money(p)}`)
    setEdit(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight">Budgets</h1>
        <p className="text-mute text-sm">{monthLabel(ym)} · {daysLeft} day{daysLeft === 1 ? '' : 's'} left</p>
      </div>

      <section className="card p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-sky/10 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="text-sm text-mute">Monthly spending limit</div>
            <div className="font-display text-3xl sm:text-4xl font-semibold num mt-1">{limit ? money(limit) : 'Not set'}</div>
          </div>
          <button className="btn-ghost shrink-0" onClick={() => open('monthly', 'Monthly')}>{limit ? <><Pencil size={16} /> Edit</> : <><Plus size={16} /> Set limit</>}</button>
        </div>
        {limit > 0 && (
          <div className="relative mt-5">
            <div className="relative">
              <ProgressBar value={t.expense / limit} level={level} className="h-3" />
              <div className="absolute -top-1 h-5 w-0.5 bg-white/60 rounded" style={{ left: `${Math.min(100, (pace / limit) * 100)}%` }} title="Expected spend by today" />
            </div>
            <div className="flex justify-between text-xs text-mute mt-2 num">
              <span>{money(t.expense)} spent ({Math.round((t.expense / limit) * 100)}%)</span>
              <span className={levelClass[level]}>{levelText[level]}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="rounded-xl bg-raised px-3 py-2.5">
                <div className="text-xs text-mute">{t.expense > limit ? 'Overspent' : 'Left to spend'}</div>
                <div className={`font-semibold num ${t.expense > limit ? 'text-loss' : ''}`}>{money(Math.abs(limit - t.expense))}</div>
              </div>
              <div className="rounded-xl bg-raised px-3 py-2.5">
                <div className="text-xs text-mute">Safe daily spend</div>
                <div className="font-semibold num">{money(Math.round(perDay))}</div>
              </div>
            </div>
            {level !== 'ok' && (
              <div className={`mt-4 flex gap-2 rounded-xl px-3 py-2.5 text-sm ${level === 'over' ? 'bg-loss-soft text-loss' : 'bg-warn-soft text-warn'}`} role="alert">
                {level === 'over' ? <CircleAlert size={18} className="shrink-0" /> : <TriangleAlert size={18} className="shrink-0" />}
                {level === 'over' ? `Overspending alert: ${money(t.expense - limit)} above your monthly limit.` : `You've crossed 80% of your monthly budget with ${daysLeft} days to go.`}
              </div>
            )}
            {catTotal > limit && <p className="text-xs text-warn mt-3">Category budgets add up to {money(catTotal)}, more than your monthly limit.</p>}
          </div>
        )}
      </section>

      <section>
        <SectionTitle title="Category budgets" sub={budgeted.length ? `${budgeted.length} active · ${money(catTotal)} allocated` : 'Give each category its own cap'} />
        {budgeted.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-3">
            {budgeted.map(({ c, spent, limit, level }, i) => (
              <div key={c.id} className="card p-4 animate-rise" style={{ animationDelay: `${i * 30}ms` }}>
                <div className="flex items-center gap-3">
                  <CategoryIcon category={c} />
                  <div className="flex-1 overflow-hidden">
                    <div className="font-medium truncate">{c.name}</div>
                    <div className="text-xs text-mute num">{money(spent)} of {money(limit)}</div>
                  </div>
                  <button className="icon-btn -mr-2" aria-label={`Edit ${c.name} budget`} onClick={() => open(c.id, c.name)}><Pencil size={16} /></button>
                </div>
                <ProgressBar value={spent / limit} level={level} className="mt-3" />
                <div className="flex justify-between text-xs mt-1.5">
                  <span className={`inline-flex items-center gap-1 ${levelClass[level]}`}>
                    {level === 'over' ? <CircleAlert size={13} /> : level === 'warn' ? <TriangleAlert size={13} /> : <CircleCheck size={13} />}
                    {levelText[level]}
                  </span>
                  <span className="text-mute num">{level === 'over' ? `${money(spent - limit)} over` : `${money(limit - spent)} left`}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card p-6 text-center text-mute text-sm"><Target className="mx-auto mb-2 text-sky" />No category budgets yet. Pick a category below to set one.</div>
        )}
      </section>

      {unbudgeted.length > 0 && (
        <section>
          <SectionTitle title="No budget set" sub="Spending this month" />
          <div className="card divide-y divide-line">
            {unbudgeted.map(({ c, spent }) => (
              <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                <CategoryIcon category={c} size={36} />
                <div className="flex-1 overflow-hidden"><div className="truncate text-sm font-medium">{c.name}</div><div className="text-xs text-mute num">{money(spent)} spent</div></div>
                <button className="chip hover:border-sky" onClick={() => open(c.id, c.name)}><Plus size={14} /> Set</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={`${edit?.name ?? ''} budget`} size="sm"
        footer={
          <div className="flex gap-3">
            {edit && (edit.id === 'monthly' ? limit : data.budgets.categories[edit.id]) ? <button className="btn-danger" onClick={() => save(true)}>Remove</button> : null}
            <button className="btn-ghost flex-1" onClick={() => setEdit(null)}>Cancel</button>
            <button className="btn-primary flex-1" type="submit" form="budget-form">Save</button>
          </div>
        }>
        <form id="budget-form" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
          <label className="label" htmlFor="budget-amt">Limit per month</label>
          <div className={`flex items-center rounded-xl bg-raised border px-3 h-12 focus-within:border-sky ${error ? 'border-loss' : 'border-line'}`}>
            <span className="text-mute mr-2">₹</span>
            <input id="budget-amt" autoFocus inputMode="decimal" className="flex-1 bg-transparent outline-none num" value={value} placeholder="0" onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ''))} />
          </div>
          {error && <p className="text-loss text-xs mt-1.5" role="alert">{error}</p>}
          <p className="text-xs text-mute mt-3">You'll get a warning at 80% and an alert when you go over.</p>
        </form>
      </Modal>
    </div>
  )
}
