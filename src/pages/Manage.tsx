import { useRef, useState, type ReactNode } from 'react'
import { CloudCheck, CloudOff, LogOut, Copy, Database, Download, FileJson, FileSpreadsheet, Lock, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { useStore } from '../state/store'
import { useToast } from '../state/toast'
import { useAuth } from '../state/auth'
import { CATEGORY_COLORS } from '../lib/categories'
import { copyText, saveFile, toCSV, toJSON } from '../lib/exporters'
import { validateData } from '../lib/storage'
import { todayISO } from '../lib/format'
import { CategoryIcon, ICONS } from '../components/ui/CategoryIcon'
import { ConfirmDialog, Modal } from '../components/ui/Modal'
import { SectionTitle, Segmented } from '../components/ui/bits'
import type { AppData, Category, IconKey, TxType } from '../types'

export default function Manage() {
  const store = useStore()
  const { data } = store
  const toast = useToast()
  const auth = useAuth()
  const [tab, setTab] = useState<TxType>('expense')
  const [catEdit, setCatEdit] = useState<{ open: boolean; cat: Category | null }>({ open: false, cat: null })
  const [name, setName] = useState('')
  const [color, setColor] = useState(CATEGORY_COLORS[0])
  const [icon, setIcon] = useState<IconKey>('dots')
  const [nameErr, setNameErr] = useState('')
  const [confirm, setConfirm] = useState<null | { title: string; message: string; label: string; run: () => void }>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const counts = new Map<string, number>()
  for (const t of data.transactions) counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1)
  const list = data.categories.filter((c) => c.type === tab)

  function openCat(cat: Category | null) {
    setName(cat?.name ?? ''); setColor(cat?.color ?? CATEGORY_COLORS[(list.length + 3) % CATEGORY_COLORS.length]); setIcon(cat?.icon ?? 'dots'); setNameErr('')
    setCatEdit({ open: true, cat })
  }
  function saveCat() {
    const n = name.trim()
    if (!n) return setNameErr('Give the category a name')
    if (n.length > 24) return setNameErr('Keep it under 24 characters')
    const type = catEdit.cat?.type ?? tab
    if (data.categories.some((c) => c.type === type && c.id !== catEdit.cat?.id && c.name.toLowerCase() === n.toLowerCase())) return setNameErr('A category with this name already exists')
    if (catEdit.cat) { store.updateCategory({ ...catEdit.cat, name: n, color, icon }); toast('Category updated') }
    else { store.addCategory({ name: n, type, color, icon }); toast(`Category “${n}” added`) }
    setCatEdit({ open: false, cat: null })
  }

  const stamp = todayISO()
  async function exportFile(kind: 'json' | 'csv') {
    const ok = kind === 'json'
      ? await saveFile(`spendwise-backup-${stamp}.json`, toJSON(data), 'application/json')
      : await saveFile(`spendwise-transactions-${stamp}.csv`, toCSV(data), 'text/csv')
    toast(ok ? `${kind.toUpperCase()} export started` : 'Download was blocked. Use Copy instead.', { kind: ok ? 'ok' : 'error' })
  }
  async function copy(kind: 'json' | 'csv') {
    const ok = await copyText(kind === 'json' ? toJSON(data) : toCSV(data))
    toast(ok ? `${kind.toUpperCase()} copied to clipboard` : "Couldn't access the clipboard", { kind: ok ? 'ok' : 'error' })
  }
  async function onFile(f: File | undefined) {
    if (fileRef.current) fileRef.current.value = ''
    if (!f) return
    if (f.size > 5_000_000) return toast('File is larger than 5 MB', { kind: 'error' })
    try {
      const res = validateData(JSON.parse(await f.text()))
      if (!res.ok) return toast(res.error, { kind: 'error' })
      setPendingImport(res.data)
    } catch {
      toast("That file isn't valid JSON", { kind: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] sm:text-4xl font-semibold leading-tight">Manage</h1>
        <p className="text-mute text-sm">Categories, backups and your data</p>
      </div>

      {auth.user && (
        <section className="card p-4 flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-full bg-sky text-night font-display font-semibold text-lg shrink-0">
            {(auth.user.displayName || auth.user.email || '?').slice(0, 1).toUpperCase()}
          </span>
          <div className="flex-1 overflow-hidden">
            <div className="font-medium truncate">{auth.user.displayName || auth.user.email}</div>
            <div className="text-xs text-mute flex items-center gap-1.5 truncate">
              {store.sync === 'offline' ? <CloudOff size={13} className="text-warn" /> : <CloudCheck size={13} className="text-gain" />}
              {store.sync === 'offline' ? 'Offline, will sync later' : store.sync === 'pending' ? 'Syncing…' : 'Synced'}{auth.user.displayName ? ` · ${auth.user.email}` : ''}
            </div>
          </div>
          <button className="btn-ghost shrink-0" onClick={() => setConfirm({ title: 'Sign out?', label: 'Sign out', message: 'Your data stays safe in your account. Sign in again on any device to see it.', run: () => { auth.signOut() } })}>
            <LogOut size={16} /> Sign out
          </button>
        </section>
      )}

      <section>
        <SectionTitle title="Categories" right={<button className="btn-primary h-10" onClick={() => openCat(null)}><Plus size={16} /> New</button>} />
        <Segmented className="mb-3 max-w-xs" value={tab} onChange={setTab} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
        <div className="card divide-y divide-line">
          {list.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
              <CategoryIcon category={c} size={36} />
              <div className="flex-1 overflow-hidden">
                <div className="text-sm font-medium truncate">{c.name}</div>
                <div className="text-xs text-mute">{counts.get(c.id) ?? 0} transactions{c.custom ? ' · Custom' : ''}</div>
              </div>
              {c.custom ? (
                <>
                  <button className="icon-btn w-10 h-10" aria-label={`Edit ${c.name}`} onClick={() => openCat(c)}><Pencil size={16} /></button>
                  <button className="icon-btn w-10 h-10 hover:text-loss" aria-label={`Delete ${c.name}`} onClick={() => setConfirm({
                    title: `Delete “${c.name}”?`, label: 'Delete',
                    message: `${counts.get(c.id) ?? 0} transaction(s) will move to “${c.type === 'expense' ? 'Other' : 'Other income'}”. Any budget for it is removed.`,
                    run: () => { store.deleteCategory(c.id); toast('Category deleted') },
                  })}><Trash2 size={16} /></button>
                </>
              ) : <Lock size={14} className="text-mute/50 mr-3" aria-label="Built-in" />}
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle title="Your data" sub={store.mode === 'cloud' ? 'Saved to your account and synced across devices' : store.persisted ? 'Saved automatically in this browser' : 'Storage is blocked here; export to keep your data'} />
        <div className="grid sm:grid-cols-2 gap-3">
          <DataCard icon={FileJson} title="JSON backup" text="Everything: transactions, categories and budgets.">
            <button className="btn-ghost flex-1" onClick={() => exportFile('json')}><Download size={16} /> Export</button>
            <button className="btn-ghost w-11 px-0" aria-label="Copy JSON" onClick={() => copy('json')}><Copy size={16} /></button>
          </DataCard>
          <DataCard icon={FileSpreadsheet} title="CSV export" text="Transactions for Excel or Google Sheets.">
            <button className="btn-ghost flex-1" onClick={() => exportFile('csv')}><Download size={16} /> Export</button>
            <button className="btn-ghost w-11 px-0" aria-label="Copy CSV" onClick={() => copy('csv')}><Copy size={16} /></button>
          </DataCard>
          <DataCard icon={Upload} title="Import backup" text="Restore a SpendWise JSON file. Replaces current data.">
            <button className="btn-ghost flex-1" onClick={() => fileRef.current?.click()}><Upload size={16} /> Choose file</button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </DataCard>
          <DataCard icon={Database} title="Erase data" text="Delete all transactions, custom categories and budgets.">
            <button className="btn-danger flex-1" onClick={() => setConfirm({ title: 'Erase everything?', label: 'Erase', message: store.mode === 'cloud' ? 'This deletes all transactions, custom categories and budgets from your account on every device. Export a backup first if you might need it.' : 'This deletes all transactions, custom categories and budgets from this device. Export a backup first if you might need it.', run: () => { store.clearAll().then(() => toast('All data cleared'), () => toast("Couldn't erase your cloud data. Try again.", { kind: 'error' })) } })}><Trash2 size={16} /> Erase everything</button>
          </DataCard>
        </div>
        <p className="text-xs text-mute mt-3">{data.transactions.length} transactions · {data.categories.filter((c) => c.custom).length} custom categories</p>
      </section>

      <Modal open={catEdit.open} onClose={() => setCatEdit({ open: false, cat: null })} title={catEdit.cat ? 'Edit category' : `New ${tab} category`} size="sm"
        footer={<div className="flex gap-3"><button className="btn-ghost flex-1" onClick={() => setCatEdit({ open: false, cat: null })}>Cancel</button><button className="btn-primary flex-1" type="submit" form="cat-form">Save</button></div>}>
        <form id="cat-form" noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveCat() }}>
          <div className="flex items-center gap-3 rounded-xl bg-raised p-3">
            <CategoryIcon category={{ id: 'p', name, type: tab, color, icon }} size={44} />
            <span className="font-medium truncate">{name || 'Preview'}</span>
          </div>
          <div>
            <label className="label" htmlFor="cat-name">Name</label>
            <input id="cat-name" className={`field ${nameErr ? 'border-loss' : ''}`} maxLength={24} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pets" />
            {nameErr && <p className="text-loss text-xs mt-1.5" role="alert">{nameErr}</p>}
          </div>
          <div>
            <span className="label">Colour</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((c) => (
                <button type="button" key={c} aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)}
                  className={`w-9 h-9 rounded-full transition ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface scale-110' : ''}`} style={{ background: c }} />
              ))}
            </div>
          </div>
          <div>
            <span className="label">Icon</span>
            <div className="grid grid-cols-7 gap-1.5">
              {(Object.keys(ICONS) as IconKey[]).map((k) => {
                const I = ICONS[k]
                return (
                  <button type="button" key={k} aria-label={k} aria-pressed={icon === k} onClick={() => setIcon(k)}
                    className={`aspect-square rounded-lg grid place-items-center transition ${icon === k ? 'bg-sky text-night' : 'bg-raised text-mute hover:text-white'}`}><I size={18} /></button>
                )
              })}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.title ?? ''} message={confirm?.message} confirmLabel={confirm?.label ?? 'OK'} danger onConfirm={() => confirm?.run()} />
      <ConfirmDialog open={!!pendingImport} onClose={() => setPendingImport(null)} title="Import this backup?" confirmLabel="Import"
        message={pendingImport ? `It holds ${pendingImport.transactions.length} transactions and ${pendingImport.categories.length} categories. Your current data will be replaced.` : ''}
        onConfirm={() => { if (pendingImport) { const n = pendingImport.transactions.length; store.replaceAll(pendingImport).then(() => toast(`Imported ${n} transactions`), () => toast("Import couldn't be saved to your account.", { kind: 'error' })) } }} />
    </div>
  )
}

function DataCard({ icon: Icon, title, text, children }: { icon: typeof Copy; title: string; text: string; children: ReactNode }) {
  return (
    <div className="card p-4 flex flex-col">
      <div className="flex gap-3">
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-sky-soft text-sky shrink-0"><Icon size={19} /></span>
        <div><div className="font-medium">{title}</div><div className="text-xs text-mute">{text}</div></div>
      </div>
      <div className="flex gap-2 mt-4">{children}</div>
    </div>
  )
}
