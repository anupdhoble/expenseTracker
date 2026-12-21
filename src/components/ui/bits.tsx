import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { currentMonth, monthLabel, shiftMonth } from '../../lib/format'
import type { BudgetLevel } from '../../lib/stats'

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-12 px-6 animate-rise">
      <div className="relative mb-4">
        <div className="absolute inset-0 rounded-full bg-sky/20 blur-xl" />
        <span className="relative grid place-items-center w-16 h-16 rounded-2xl bg-raised border border-line text-sky"><Icon size={28} /></span>
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="text-mute text-sm mt-1 max-w-xs">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-surface border border-line ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-44" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      <Skeleton className="h-72" />
    </div>
  )
}

const levelColor: Record<BudgetLevel, string> = { ok: '#4fb3e8', warn: '#fbbf24', over: '#f87171', none: '#4fb3e8' }
export function ProgressBar({ value, level, color, className = '' }: { value: number; level?: BudgetLevel; color?: string; className?: string }) {
  const w = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`h-2 rounded-full bg-white/[0.06] overflow-hidden ${className}`}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${w}%`, background: color ?? levelColor[level ?? 'ok'] }} />
    </div>
  )
}

export function MonthSwitcher({ value, onChange }: { value: string; onChange: (ym: string) => void }) {
  const atNow = value >= currentMonth()
  return (
    <div className="inline-flex items-center rounded-xl bg-surface border border-line">
      <button className="icon-btn" aria-label="Previous month" onClick={() => onChange(shiftMonth(value, -1))}><ChevronLeft size={18} /></button>
      <span className="px-1 min-w-[120px] text-center text-sm font-medium">{monthLabel(value)}</span>
      <button className="icon-btn" aria-label="Next month" disabled={atNow} style={{ opacity: atNow ? 0.3 : 1 }} onClick={() => onChange(shiftMonth(value, 1))}><ChevronRight size={18} /></button>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, className = '' }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`grid gap-1 p-1 rounded-xl bg-raised border border-line ${className}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={`h-9 rounded-lg text-sm font-medium transition ${o.value === value ? 'bg-sky text-night shadow' : 'text-mute hover:text-white'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <div>
        <h2 className="font-display text-lg font-semibold leading-tight">{title}</h2>
        {sub && <p className="text-mute text-sm">{sub}</p>}
      </div>
      {right}
    </div>
  )
}
