import { money } from '../../lib/format'

interface TipProps { active?: boolean; label?: string | number; payload?: { name?: string; value?: number; color?: string; payload?: { fill?: string } }[]; labelFormat?: (l: string | number) => string }

export function ChartTooltip({ active, payload, label, labelFormat }: TipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl bg-raised/95 backdrop-blur border border-line px-3 py-2 shadow-xl text-sm">
      {label !== undefined && <div className="text-mute text-xs mb-1">{labelFormat ? labelFormat(label) : label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
          <span className="text-slate-300 capitalize">{p.name}</span>
          <span className="ml-auto pl-3 font-medium num">{money(p.value ?? 0)}</span>
        </div>
      ))}
    </div>
  )
}

export const axisProps = { stroke: '#8ea3bd', fontSize: 12, tickLine: false, axisLine: false } as const
export const gridProps = { stroke: 'rgba(255,255,255,0.06)', vertical: false } as const
