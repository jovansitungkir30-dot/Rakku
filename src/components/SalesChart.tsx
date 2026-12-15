import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Point } from '../lib/report.ts'
import { formatCompactRp, formatRupiah } from '../lib/format.ts'

export function SalesChart({ data, height = 260, showProfit }: { data: Point[]; height?: number; showProfit?: boolean }) {
  const interval = data.length > 16 ? Math.ceil(data.length / 8) - 1 : 0
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Grafik penjualan">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gOmzet" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f9a6a" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#1f9a6a" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#efe8d7" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8a958f' }} tickLine={false} axisLine={false} interval={interval} />
          <YAxis tick={{ fontSize: 11, fill: '#8a958f' }} tickLine={false} axisLine={false} tickFormatter={formatCompactRp} width={64} />
          <Tooltip
            cursor={{ stroke: '#7dcfa8', strokeDasharray: 4 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as Point
              return (
                <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lift">
                  <div className="mb-1 font-bold">{label}</div>
                  <div>Omzet: <b className="text-brand-700">{formatRupiah(p.omzet)}</b></div>
                  <div className="text-ink-soft">{p.count} transaksi</div>
                  {showProfit && <div className="text-ink-soft">Laba kotor: {formatRupiah(p.profit)}</div>}
                </div>
              )
            }}
          />
          <Area type="monotone" dataKey="omzet" stroke="#12805a" strokeWidth={2.5} fill="url(#gOmzet)" activeDot={{ r: 5 }} animationDuration={600} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
