import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { pct } from '../lib/format'

interface Props { label: string; value: string; icon: LucideIcon; tone: string; delta?: number | null; goodWhenUp?: boolean; sub?: string; delay?: number }

export function StatCard({ label, value, icon: Icon, tone, delta, goodWhenUp = true, sub, delay = 0 }: Props) {
  const up = (delta ?? 0) >= 0
  const good = delta === 0 || delta == null ? null : up === goodWhenUp
  return (
    <div className="card p-4 animate-rise" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-mute">{label}</span>
        <span className="grid place-items-center w-8 h-8 rounded-lg" style={{ background: `${tone}22`, color: tone }}><Icon size={16} /></span>
      </div>
      <div className="font-display text-[22px] sm:text-2xl font-semibold mt-2 num truncate" title={value}>{value}</div>
      <div className="mt-1 text-xs flex items-center gap-1 text-mute">
        {delta === undefined ? sub : delta === null ? 'No data last month' : (
          <>
            <span className={`inline-flex items-center font-medium ${good === null ? 'text-mute' : good ? 'text-gain' : 'text-loss'}`}>
              {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{pct(Math.abs(delta))}
            </span>
            vs last month
          </>
        )}
      </div>
    </div>
  )
}
