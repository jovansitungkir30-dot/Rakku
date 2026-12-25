import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Ban, Flame, Gem, Snail } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { Badge, Card, Chip, EmptyState, PageHeader, StatusBadge } from '../components/ui.tsx'
import { inRange, productStats } from '../lib/report.ts'
import { stockStatus } from '../lib/calc.ts'
import { addDays, endOfDay, formatCompactRp, formatNumber, formatRupiah, startOfDay } from '../lib/format.ts'

type Period = '7d' | '30d' | 'all'

function Kpi({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: string; hint: string; tone: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-ink-soft">{label}</span><span className={`grid size-8 place-items-center rounded-lg ${tone}`}><Icon className="size-4" /></span></div>
      <div className="mt-1.5 truncate text-lg font-extrabold">{value}</div>
      <div className="truncate text-xs text-ink-mute">{hint}</div>
    </Card>
  )
}

function Bars({ data, fmt, color }: { data: { name: string; v: number }[]; fmt: (n: number) => string; color: string }) {
  if (!data.length) return <EmptyState title="Belum ada data" />
  return (
    <div style={{ height: Math.max(180, data.length * 34) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="#efe8d7" />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#55625c' }} tickLine={false} axisLine={false} tickFormatter={(v: string) => (v.length > 17 ? `${v.slice(0, 16)}…` : v)} />
          <Tooltip cursor={{ fill: '#f7f3ea' }} formatter={(v) => [fmt(Number(v)), '']} separator="" />
          <Bar dataKey="v" fill={color} radius={[0, 6, 6, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function AnalyticsPage() {
  const { state } = useStore()
  const [period, setPeriod] = useState<Period>('30d')
  const [cat, setCat] = useState('all')

  const { days, stats, products } = useMemo(() => {
    const now = new Date()
    const a = period === 'all' ? new Date(2000, 0, 1) : startOfDay(addDays(now, period === '7d' ? -6 : -29))
    const sales = inRange(state.sales, a, endOfDay(now))
    const first = sales.length ? Math.min(...sales.map((s) => new Date(s.createdAt).getTime())) : now.getTime()
    const d = period === 'all' ? Math.max(1, Math.ceil((now.getTime() - first) / 86400000)) : period === '7d' ? 7 : 30
    return { days: d, stats: productStats(sales), products: state.products.filter((p) => cat === 'all' || p.categoryId === cat) }
  }, [state.sales, state.products, period, cat])

  const rows = products.map((p) => ({ p, s: stats.get(p.id) ?? { productId: p.id, qty: 0, revenue: 0, profit: 0 } }))
  const best = [...rows].filter((r) => r.s.qty > 0).sort((a, b) => b.s.qty - a.s.qty)
  const profitable = [...rows].filter((r) => r.s.profit > 0).sort((a, b) => b.s.profit - a.s.profit)
  const noSales = rows.filter((r) => r.s.qty === 0 && r.p.active)
  const slow = [...rows].filter((r) => r.s.qty > 0 && r.p.stock > 0).sort((a, b) => a.s.qty - b.s.qty).slice(0, 6)
  const low = rows.filter((r) => r.p.active && stockStatus(r.p.stock, r.p.minStock) !== 'ok').sort((a, b) => a.p.stock - b.p.stock)

  return (
    <div className="space-y-4">
      <PageHeader title="Analitik Produk" subtitle="Performa produk dari transaksi penjualan yang sebenarnya." pose="berikutnya" say="Berikutnya: lihat mana yang laris dan mana yang jalan di tempat." />
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <div className="flex gap-1.5">{([['7d', '7 hari'], ['30d', '30 hari'], ['all', 'Semua']] as const).map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}</div>
        <select className="input max-w-xs" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori">
          <option value="all">Semua kategori</option>
          {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Flame} label="Terlaris" value={best[0]?.p.name ?? '—'} hint={best[0] ? `${formatNumber(best[0].s.qty)} ${best[0].p.unit} terjual` : 'Belum ada penjualan'} tone="bg-brand-50 text-brand-600" />
        <Kpi icon={Gem} label="Paling Menguntungkan" value={profitable[0]?.p.name ?? '—'} hint={profitable[0] ? `Laba kotor ${formatRupiah(profitable[0].s.profit)}` : 'Belum ada data'} tone="bg-sky-50 text-sky-600" />
        <Kpi icon={AlertTriangle} label="Stok Rendah" value={`${low.length} produk`} hint="Di bawah / sama dengan minimum" tone="bg-amber-soft text-amber-700" />
        <Kpi icon={Ban} label="Tanpa Penjualan" value={`${noSales.length} produk`} hint="Tidak laku pada periode ini" tone="bg-red-soft text-red-600" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5"><h2 className="mb-3 font-bold">Produk Terlaris (unit)</h2><Bars data={best.slice(0, 8).map((r) => ({ name: r.p.name, v: r.s.qty }))} fmt={(n) => `${formatNumber(n)} unit`} color="#1f9a6a" /></Card>
        <Card className="p-5"><h2 className="mb-3 font-bold">Paling Menguntungkan (laba kotor)</h2><Bars data={profitable.slice(0, 8).map((r) => ({ name: r.p.name, v: r.s.profit }))} fmt={formatRupiah} color="#0e7490" /></Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Snail className="size-4 text-amber-600" />Perputaran Lambat</h2>
          {slow.length === 0 ? <EmptyState title="Belum ada data" /> : (
            <ul className="space-y-2.5 text-sm">
              {slow.map(({ p, s }) => {
                const cover = Math.round(p.stock / (s.qty / days))
                return (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-ink-soft">{s.qty} terjual · stok {p.stock}</div></div>
                    <Badge tone={cover > 60 ? 'low' : 'neutral'}>±{cover} hari stok</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><AlertTriangle className="size-4 text-amber-600" />Stok Rendah</h2>
          {low.length === 0 ? <EmptyState title="Semua stok aman" /> : (
            <ul className="scroll-thin max-h-72 space-y-2.5 overflow-y-auto text-sm">
              {low.map(({ p }) => <li key={p.id} className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-ink-soft">{p.stock}/{p.minStock} {p.unit}</div></div><StatusBadge status={stockStatus(p.stock, p.minStock)} /></li>)}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Ban className="size-4 text-red-500" />Tanpa Penjualan</h2>
          {noSales.length === 0 ? <EmptyState title="Semua produk laku" /> : (
            <ul className="scroll-thin max-h-72 space-y-2.5 overflow-y-auto text-sm">
              {noSales.map(({ p }) => <li key={p.id} className="flex items-center justify-between gap-2"><div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-ink-soft">Stok {p.stock} {p.unit}</div></div><span className="shrink-0 text-xs font-semibold text-ink-soft">{formatCompactRp(p.stock * p.cost)} tertahan</span></li>)}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
