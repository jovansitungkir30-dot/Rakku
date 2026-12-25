import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, Boxes, ClipboardList, Coins, PackageCheck, PackagePlus, Plus, Receipt as ReceiptIcon, ShoppingCart, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useDerived } from '../lib/hooks.ts'
import { Badge, Button, Card, EmptyState, StatusBadge, Tabs } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { SalesChart } from '../components/SalesChart.tsx'
import { ProductForm } from '../components/ProductForm.tsx'
import { Mascot, useTip } from '../components/Mascot.tsx'
import type { Pose } from '../components/Mascot.tsx'
import { ReceiptModal } from '../components/Receipt.tsx'
import { dailySeries, hourlySeries, summarize } from '../lib/report.ts'
import { addDays, endOfDay, formatNumber, formatRupiah, formatTime, startOfDay } from '../lib/format.ts'
import { saleItemCount } from '../lib/calc.ts'
import { computeHealth } from '../lib/health.ts'
import type { Sale } from '../lib/types.ts'

type Period = 'today' | '7d' | '30d'

function Stat({ icon: Icon, label, value, hint, tone = 'brand' }: { icon: LucideIcon; label: string; value: string; hint: string; tone?: 'brand' | 'amber' | 'red' | 'sky' }) {
  const t = { brand: 'bg-brand-50 text-brand-600', amber: 'bg-amber-soft text-amber-700', red: 'bg-red-soft text-red-600', sky: 'bg-sky-50 text-sky-600' }[tone]
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold text-ink-soft">{label}</span>
        <span className={`grid size-9 place-items-center rounded-xl ${t}`}><Icon className="size-[18px]" /></span>
      </div>
      <div className="mt-2 truncate text-xl font-extrabold tracking-tight sm:text-2xl">{value}</div>
      <div className="mt-0.5 truncate text-xs text-ink-mute">{hint}</div>
    </Card>
  )
}

export function Dashboard() {
  const { state } = useStore()
  const { restock, catById, completedSales } = useDerived()
  const nav = useNavigate()
  const [period, setPeriod] = useState<Period>('7d')
  const [addOpen, setAddOpen] = useState(false)
  const [receipt, setReceipt] = useState<Sale | null>(null)

  const today = useMemo(() => summarize(completedSales.filter((s) => new Date(s.createdAt) >= startOfDay(new Date()))), [completedSales])
  const activeProducts = state.products.filter((p) => p.active)
  const stockValue = state.products.reduce((s, p) => s + p.stock * p.cost, 0)
  const outCount = restock.filter((p) => p.stock === 0).length

  const chart = useMemo(() => {
    const n = new Date()
    if (period === 'today') return hourlySeries(state.sales, n)
    return dailySeries(state.sales, addDays(startOfDay(n), period === '7d' ? -6 : -29), endOfDay(n))
  }, [state.sales, period])
  const periodTotal = chart.reduce((s, p) => s + p.omzet, 0)
  const health = useMemo(() => computeHealth(state), [state])
  const hour = new Date().getHours()
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam'
  const [tip, nextTip] = useTip()
  const heroPose = ({ good: 'selamat-datang', attention: 'semangat', action: 'kerjo-dulu' } as const)[health.level] satisfies Pose
  const heroText = health.level === 'action'
    ? `Ada ${restock.length} produk perlu diurus${outCount ? ` (${outCount} sudah habis)` : ''}. Kerjo dulu yuk, mulai dari rekomendasi restok.`
    : health.level === 'attention'
      ? `${state.settings.name} lumayan sehat, tapi ada ${restock.length} produk yang perlu dipantau. Semangat!`
      : `${state.settings.name} dalam kondisi prima. Hari ini sudah ${today.count} transaksi.`
  const recent = [...completedSales].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)

  const actions = [
    { label: 'Transaksi Baru', icon: ShoppingCart, onClick: () => nav('/kasir'), primary: true },
    { label: 'Tambah Produk', icon: Plus, onClick: () => setAddOpen(true) },
    { label: 'Catat Pembelian', icon: ClipboardList, onClick: () => nav('/pembelian') },
    { label: 'Lihat Rak', icon: Boxes, onClick: () => nav('/rak') },
  ]

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 via-cream-50 to-amber-soft p-5 ring-1 ring-line sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-brand-100/70 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-amber-soft blur-3xl" aria-hidden />
        <div className="relative grid items-center gap-2 md:grid-cols-[1fr_auto] md:gap-8">
          <div className="order-2 md:order-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-line">Rara · kasir {state.settings.name}</span>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{greeting},<br /><span className="text-brand-600">{state.settings.owner}!</span></h1>
            <p className="mt-3 max-w-xl text-base text-ink-soft sm:text-lg">{heroText}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {actions.map((a) => (
                <Button key={a.label} variant={a.primary ? 'primary' : 'secondary'} icon={<a.icon className="size-4" />} onClick={a.onClick}>{a.label}</Button>
              ))}
            </div>
            <p className="mt-5 max-w-xl rounded-2xl bg-white/70 px-4 py-2.5 text-sm text-ink-soft ring-1 ring-line"><b className="text-brand-700">Tips Rara:</b> {tip} <button type="button" onClick={nextTip} className="font-semibold text-brand-700 underline-offset-2 hover:underline">Tips lain</button></p>
          </div>
          <button type="button" onClick={nextTip} aria-label="Colek Rara untuk tips lain" className="order-1 mx-auto cursor-pointer rounded-3xl md:order-2">
            <span className="md:hidden"><Mascot pose={heroPose} size={200} /></span>
            <span className="hidden md:block"><Mascot pose={heroPose} size={320} /></span>
          </button>
        </div>
      </section>

      <Card className={`flex flex-col gap-3 border-l-4 p-4 sm:flex-row sm:items-start ${{ good: 'border-l-brand-500', attention: 'border-l-amber-400', action: 'border-l-red-400' }[health.level]}`}>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${{ good: 'bg-brand-50 text-brand-600', attention: 'bg-amber-soft text-amber-700', action: 'bg-red-soft text-red-600' }[health.level]}`}><Activity className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="font-extrabold">{health.title}</h2><Badge tone={{ good: 'ok', attention: 'low', action: 'critical' }[health.level] as 'ok' | 'low' | 'critical'}>Kesehatan Toko</Badge></div>
          <ul className="mt-2 grid gap-x-6 gap-y-1 text-xs text-ink-soft sm:grid-cols-2">
            {health.reasons.map((r, i) => <li key={i} className="flex gap-1.5"><span className={r.tone === 'ok' ? 'text-brand-500' : r.tone === 'warn' ? 'text-amber-500' : 'text-red-500'}>●</span>{r.text}</li>)}
          </ul>
        </div>
        {health.level !== 'good' && <Button size="sm" variant="secondary" onClick={() => nav('/restok')}>Lihat Rekomendasi</Button>}
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat icon={Wallet} label="Omzet Hari Ini" value={formatRupiah(today.omzet)} hint={`Laba kotor ${formatRupiah(today.profit)}`} />
        <Stat icon={ReceiptIcon} label="Transaksi Hari Ini" value={formatNumber(today.count)} hint={`${formatNumber(today.items)} barang terjual`} tone="sky" />
        <Stat icon={PackageCheck} label="Produk Aktif" value={formatNumber(activeProducts.length)} hint={`${state.products.length} total di katalog`} />
        <Stat icon={Coins} label="Nilai Persediaan" value={formatRupiah(stockValue)} hint="Stok × harga modal" tone="sky" />
        <Stat icon={AlertTriangle} label="Perlu Restok" value={formatNumber(restock.length)} hint={outCount ? `${outCount} produk habis` : 'Stok ≤ batas minimum'} tone={restock.length ? (outCount ? 'red' : 'amber') : 'brand'} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold">Ringkasan Penjualan</h2>
              <p className="text-xs text-ink-soft">Total periode ini: <b className="text-ink">{formatRupiah(periodTotal)}</b></p>
            </div>
            <Tabs<Period> value={period} onChange={setPeriod} tabs={[{ id: 'today', label: 'Hari ini' }, { id: '7d', label: '7 hari' }, { id: '30d', label: '30 hari' }]} />
          </div>
          {periodTotal === 0 ? <EmptyState title="Belum ada penjualan" text="Grafik akan terisi setelah ada transaksi di kasir." action={<Button onClick={() => nav('/kasir')}>Buka Kasir</Button>} /> : <SalesChart data={chart} />}
        </Card>

        <Card className="flex flex-col p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Restock Alert</h2>
            <Badge tone={restock.length ? 'low' : 'ok'}>{restock.length} produk</Badge>
          </div>
          {restock.length === 0 ? <EmptyState pose="beres" title="Semua stok aman" text="Tidak ada produk di bawah batas minimum." /> : (
            <ul className="scroll-thin -mx-1 max-h-[22rem] flex-1 space-y-1 overflow-y-auto px-1">
              {restock.slice(0, 8).map((p) => {
                const st = p.stock === 0 ? 'out' : p.stock <= Math.floor(p.minStock / 2) ? 'critical' : 'low'
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-cream-50">
                    <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{p.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft">
                        <span>Sisa <b className="text-ink">{p.stock}</b> / min {p.minStock}</span>
                        <StatusBadge status={st} />
                      </div>
                    </div>
                    <button onClick={() => nav(`/pembelian?produk=${p.id}`)} data-tip="Tambah stok" aria-label={`Tambah stok ${p.name}`} className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100"><PackagePlus className="size-4" /></button>
                  </li>
                )
              })}
            </ul>
          )}
          {restock.length > 8 && <Link to="/rak" className="mt-3 text-center text-xs font-semibold text-brand-600 hover:underline">Lihat semua di rak →</Link>}
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Transaksi Terakhir</h2>
          <Link to="/laporan" className="text-xs font-semibold text-brand-600 hover:underline">Lihat semua →</Link>
        </div>
        {recent.length === 0 ? <EmptyState title="Belum ada transaksi" text="Transaksi dari kasir akan muncul di sini." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">No. Transaksi</th><th className="pb-2 font-semibold">Waktu</th><th className="pb-2 text-right font-semibold">Item</th><th className="pb-2 font-semibold pl-6">Metode</th><th className="pb-2 text-right font-semibold">Total</th></tr></thead>
              <tbody>
                {recent.map((s) => (
                  <tr key={s.id} onClick={() => setReceipt(s)} className="cursor-pointer border-b border-line/60 last:border-0 hover:bg-cream-50">
                    <td className="py-2.5 font-mono text-xs font-semibold">{s.number}</td>
                    <td className="py-2.5 text-ink-soft">{formatTime(s.createdAt)}</td>
                    <td className="py-2.5 text-right">{saleItemCount(s)}</td>
                    <td className="py-2.5 pl-6"><Badge>{s.payment}</Badge></td>
                    <td className="py-2.5 text-right font-bold">{formatRupiah(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ProductForm open={addOpen} onClose={() => setAddOpen(false)} />
      <ReceiptModal sale={receipt} settings={state.settings} onClose={() => setReceipt(null)} />
    </div>
  )
}
