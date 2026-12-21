import { Pencil, Trash2 } from 'lucide-react'
import type { Category, Transaction } from '../types'
import { money } from '../lib/format'
import { CategoryIcon } from './ui/CategoryIcon'

interface Props { tx: Transaction; category?: Category; onEdit: (t: Transaction) => void; onDelete?: (t: Transaction) => void; showDate?: string }

export function TransactionRow({ tx, category, onEdit, onDelete, showDate }: Props) {
  const income = tx.type === 'income'
  return (
    <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.03] transition">
      <button className="flex items-center gap-3 flex-1 text-left min-h-[44px]" onClick={() => onEdit(tx)} aria-label={`Edit ${tx.description}`}>
        <CategoryIcon category={category} />
        <div className="flex-1 overflow-hidden">
          <div className="font-medium truncate">{tx.description}</div>
          <div className="text-xs text-mute truncate">
            {category?.name ?? 'Uncategorised'} · {tx.paymentMethod}{showDate ? ` · ${showDate}` : ''}{tx.notes ? ' · ' + tx.notes : ''}
          </div>
        </div>
        <div className={`font-semibold num whitespace-nowrap ${income ? 'text-gain' : 'text-slate-100'}`}>
          {income ? '+' : '−'}{money(tx.amount)}
        </div>
      </button>
      {onDelete && (
        <div className="hidden md:flex opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
          <button className="icon-btn w-9 h-9" aria-label="Edit" onClick={() => onEdit(tx)}><Pencil size={16} /></button>
          <button className="icon-btn w-9 h-9 hover:text-loss" aria-label="Delete" onClick={() => onDelete(tx)}><Trash2 size={16} /></button>
        </div>
      )}
    </div>
  )
}
