import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CatSlice } from '../lib/stats'
import { money, moneyCompact } from '../lib/format'
import { ChartTooltip } from './ui/charts'

export function CategoryDonut({ slices, total, limit = 6, stacked }: { slices: CatSlice[]; total: number; limit?: number; stacked?: boolean }) {
  const top = slices.slice(0, limit)
  const rest = slices.slice(limit).reduce((a, s) => a + s.value, 0)
  const data = rest ? [...top, { id: '_rest', name: 'Everything else', color: '#475569', value: rest, share: rest / total }] : top
  return (
    <div className={`grid sm:grid-cols-[180px_minmax(0,1fr)] ${stacked ? 'lg:grid-cols-1' : ''} gap-5 items-center`}>
      <div className="relative h-[180px] w-[180px] mx-auto">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={86} paddingAngle={2} stroke="none" cornerRadius={4} animationDuration={700}>
              {data.map((d) => <Cell key={d.id} fill={d.color} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 grid place-items-center pointer-events-none text-center">
          <div>
            <div className="text-xs text-mute">Spent</div>
            <div className="font-display text-lg font-semibold num">{moneyCompact(total)}</div>
          </div>
        </div>
      </div>
      <ul className="space-y-2.5">
        {data.map((d) => (
          <li key={d.id} className="text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
              <span className="truncate flex-1">{d.name}</span>
              <span className="text-mute text-xs num">{Math.round(d.share * 100)}%</span>
              <span className="font-medium num min-w-[84px] text-right">{money(d.value)}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
