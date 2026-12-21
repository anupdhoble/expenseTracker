import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { Modal, ConfirmDialog } from './ui/Modal'
import { Segmented } from './ui/bits'
import { CategoryIcon } from './ui/CategoryIcon'
import { useStore } from '../state/store'
import { useToast } from '../state/toast'
import { PAYMENT_METHODS, type PaymentMethod, type Transaction, type TxType } from '../types'
import { MAX_AMOUNT, isValidISO, money, paiseToInput, parseAmount, todayISO } from '../lib/format'

interface Props { open: boolean; onClose: () => void; editing?: Transaction | null; defaultType?: TxType }
type Errors = Partial<Record<'amount' | 'category' | 'date' | 'description' | 'notes' | 'form', string>>

export function TransactionForm({ open, onClose, editing, defaultType = 'expense' }: Props) {
  const { data, addTx, updateTx, deleteTx, restoreTx } = useStore()
  const toast = useToast()
  const [type, setType] = useState<TxType>(defaultType)
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [method, setMethod] = useState<PaymentMethod>('UPI')
  const [description, setDescription] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const busyRef = useRef(false)

  useEffect(() => {
    if (!open) return
    setErrors({}); setBusy(false); busyRef.current = false
    if (editing) {
      setType(editing.type); setAmount(paiseToInput(editing.amount)); setCategoryId(editing.categoryId); setDate(editing.date)
      setMethod(editing.paymentMethod); setDescription(editing.description); setNotes(editing.notes ?? '')
    } else {
      setType(defaultType); setAmount(''); setCategoryId(''); setDate(todayISO()); setMethod('UPI'); setDescription(''); setNotes('')
    }
  }, [open, editing, defaultType])

  const cats = data.categories.filter((c) => c.type === type)

  function validate() {
    const e: Errors = {}
    const p = parseAmount(amount)
    if (!amount.trim()) e.amount = 'Enter an amount'
    else if (p === null) e.amount = 'Use numbers with up to 2 decimals, e.g. 249.50'
    else if (p <= 0) e.amount = 'Amount must be more than ₹0'
    else if (p > MAX_AMOUNT) e.amount = `Amount can't exceed ${money(MAX_AMOUNT)}`
    if (!cats.some((c) => c.id === categoryId)) e.category = 'Pick a category'
    if (!isValidISO(date)) e.date = 'Pick a valid date'
    else if (date > todayISO()) e.date = "Date can't be in the future"
    else if (date < '2000-01-01') e.date = 'Date is too far in the past'
    if (!description.trim()) e.description = 'Add a short description'
    else if (description.trim().length > 80) e.description = 'Keep it under 80 characters'
    if (notes.length > 300) e.notes = 'Notes must be under 300 characters'
    setErrors(e)
    return Object.keys(e).length ? null : (p as number)
  }

  function submit(ev: FormEvent) {
    ev.preventDefault()
    if (busyRef.current) return // ignore rapid double submits
    const paise = validate()
    if (paise === null) return
    busyRef.current = true
    setBusy(true)
    const input = { type, amount: paise, categoryId, date, paymentMethod: method, description: description.trim(), notes: notes.trim() || undefined }
    if (editing) {
      updateTx(editing.id, input)
      toast('Transaction updated')
      onClose()
    } else {
      const res = addTx(input)
      if (!res.ok) {
        setErrors({ form: res.error })
        busyRef.current = false
        setBusy(false)
        return
      }
      toast(`${type === 'income' ? 'Income' : 'Expense'} of ${money(paise)} added`)
      onClose()
    }
  }

  function remove() {
    if (!editing) return
    const tx = deleteTx(editing.id)
    onClose()
    if (tx) toast('Transaction deleted', { action: { label: 'Undo', run: () => restoreTx(tx) } })
  }

  const clear = (k: keyof Errors) => errors[k] && setErrors((e) => ({ ...e, [k]: undefined, form: undefined }))
  const err = (k: keyof Errors) => errors[k] && <p className="text-loss text-xs mt-1.5" role="alert">{errors[k]}</p>

  return (
    <>
      <Modal open={open} onClose={onClose} title={editing ? 'Edit transaction' : 'New transaction'}
        footer={
          <div className="flex gap-3">
            {editing && (
              <button type="button" className="btn-danger w-11 px-0" aria-label="Delete transaction" onClick={() => setConfirmDel(true)}><Trash2 size={18} /></button>
            )}
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" form="tx-form" className="btn-primary flex-[2]" disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save changes' : `Add ${type}`}
            </button>
          </div>
        }>
        <form id="tx-form" onSubmit={submit} noValidate className="space-y-4 pt-1">
          <Segmented value={type} onChange={(v) => { setType(v); setCategoryId('') }}
            options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />

          <div>
            <label htmlFor="tx-amount" className="label">Amount</label>
            <div className={`flex items-center rounded-2xl bg-raised border px-4 h-16 transition-colors focus-within:border-sky ${errors.amount ? 'border-loss' : 'border-line'}`}>
              <span className={`font-display text-2xl mr-2 ${type === 'income' ? 'text-gain' : 'text-flame'}`}>₹</span>
              <input id="tx-amount" inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount}
                onChange={(e) => { setAmount(e.target.value.replace(/[^\d.,]/g, '')); clear('amount') }}
                className="flex-1 bg-transparent font-display text-3xl font-semibold outline-none num placeholder:text-white/20" style={{ fontSize: 28 }} />
            </div>
            {err('amount')}
          </div>

          <div>
            <span className="label">Category</span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {cats.map((c) => (
                <button type="button" key={c.id} onClick={() => { setCategoryId(c.id); clear('category') }} aria-pressed={categoryId === c.id}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 pt-2.5 text-xs transition ${categoryId === c.id ? 'border-sky bg-sky-soft text-white' : 'border-line bg-raised/60 text-slate-300 hover:bg-raised'}`}>
                  <CategoryIcon category={c} size={32} />
                  <span className="truncate w-full text-center">{c.name}</span>
                </button>
              ))}
            </div>
            {err('category')}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-date" className="label">Date</label>
              <input id="tx-date" type="date" max={todayISO()} value={date} onChange={(e) => { setDate(e.target.value); clear('date') }} className={`field ${errors.date ? 'border-loss' : ''}`} />
              {err('date')}
            </div>
            <div>
              <label htmlFor="tx-method" className="label">Payment method</label>
              <select id="tx-method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="field">
                {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="label">Description</label>
            <input id="tx-desc" maxLength={80} placeholder={type === 'expense' ? 'e.g. Swiggy order' : 'e.g. Monthly salary'} value={description}
              onChange={(e) => { setDescription(e.target.value); clear('description') }} className={`field ${errors.description ? 'border-loss' : ''}`} />
            {err('description')}
          </div>

          <div>
            <label htmlFor="tx-notes" className="label">Notes <span className="text-mute/60">(optional)</span></label>
            <textarea id="tx-notes" rows={2} maxLength={300} value={notes} onChange={(e) => { setNotes(e.target.value); clear('notes') }}
              className="field h-auto py-2.5 resize-none" placeholder="Anything worth remembering" />
            {err('notes')}
          </div>
          {errors.form && <p className="text-loss text-sm rounded-xl bg-loss-soft px-3 py-2" role="alert">{errors.form}</p>}
        </form>
      </Modal>
      <ConfirmDialog open={confirmDel} onClose={() => setConfirmDel(false)} onConfirm={remove} danger confirmLabel="Delete"
        title="Delete transaction?" message={<>“{editing?.description}” for {editing ? money(editing.amount) : ''} will be removed. You can undo right after.</>} />
    </>
  )
}
