import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Ban, ChevronDown, Download, Receipt as ReceiptIcon } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, Chip, ConfirmDialog, EmptyState, Field, PageHeader, Tabs, cn } from '../components/ui.tsx'
import { ReceiptModal } from '../components/Receipt.tsx'
import { SalesChart } from '../components/SalesChart.tsx'
import { MOVEMENT_LABEL } from '../components/ProductDetail.tsx'
import { dailySeries, hourlySeries, inRange, summarize, topProducts } from '../lib/report.ts'
import { saleGrossProfit, saleItemCount } from '../lib/calc.ts'
import { addDays, downloadFile, endOfDay, formatDate, formatDateTime, formatNumber, formatRupiah, startOfDay, toCsv, toDateInput } from '../lib/format.ts'
import type { MovementType, Sale } from '../lib/types.ts'

type Tab = 'sales' | 'purchases' | 'movements' | 'report' | 'activity'
type Preset = 'today' | '7d' | '30d' | 'month' | 'all' | 'custom'
const PAGE = 40

export function ReportsPage() {
  const { state, voidSale } = useStore()
  const toast = useToast()
  const [params] = useSearchParams()
  const trx = params.get('trx')
  const [tab, setTab] = useState<Tab>(trx ? 'sales' : 'report')
  const [preset, setPreset] = useState<Preset>(trx ? 'all' : '30d')
  const [from, setFrom] = useState(toDateInput(addDays(new Date(), -6)))
  const [to, setTo] = useState(toDateInput(new Date()))
  const [open, setOpen] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Sale | null>(null)
  const [voiding, setVoiding] = useState<Sale | null>(null)
  const [reason, setReason] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [mvType, setMvType] = useState<'all' | MovementType>('all')
  const [mvProduct, setMvProduct] = useState('all')

  useEffect(() => {
    if (!trx) return
    const s = state.sales.find((x) => x.number === trx)
    if (s) { setOpen(s.id); setReceipt(s) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const range = useMemo(() => {
    const n = new Date()
    switch (preset) {
      case 'today': return { a: startOfDay(n), b: endOfDay(n) }
      case '7d': return { a: startOfDay(addDays(n, -6)), b: endOfDay(n) }
      case '30d': return { a: startOfDay(addDays(n, -29)), b: endOfDay(n) }
      case 'month': return { a: new Date(n.getFullYear(), n.getMonth(), 1), b: endOfDay(n) }
      case 'all': return { a: new Date(2000, 0, 1), b: endOfDay(n) }
      default: {
        const a = new Date(`${from}T00:00:00`), b = new Date(`${to}T23:59:59.999`)
        return { a: a <= b ? a : b, b: a <= b ? b : a }
      }
    }
  }, [preset, from, to])

  const sales = useMemo(() => inRange(state.sales, range.a, range.b).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [state.sales, range])
  const purchases = useMemo(() => inRange(state.purchases, range.a, range.b).sort((a, b) => b.date.localeCompare(a.date)), [state.purchases, range])
  const movements = useMemo(
    () => inRange(state.movements, range.a, range.b).filter((m) => (mvType === 'all' || m.type === mvType) && (mvProduct === 'all' || m.productId === mvProduct)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.movements, range, mvType, mvProduct],
  )
  const activity = useMemo(() => inRange(state.activity.map((a) => ({ ...a, createdAt: a.at })), range.a, range.b).sort((a, b) => b.at.localeCompare(a.at)), [state.activity, range])
  const sum = useMemo(() => summarize(sales), [sales])
  const top = useMemo(() => topProducts(sales), [sales])
  const chart = useMemo(() => {
    if (toDateInput(range.a) === toDateInput(range.b)) return hourlySeries(sales, range.a)
    const start = preset === 'all' ? startOfDay(new Date(sales.length ? sales[sales.length - 1].createdAt : Date.now())) : range.a
    return dailySeries(sales, start, range.b)
  }, [sales, range, preset])

  const changeTab = (t: Tab) => { setTab(t); setLimit(PAGE); setOpen(null) }

  function doVoid() {
    if (!voiding) return
    const r = voidSale(voiding.id, reason)
    if (r.ok) toast(`Transaksi ${voiding.number} dibatalkan, stok dikembalikan`)
    else toast(r.error, 'error')
    setReason('')
  }

  function exportCsv() {
    const stamp = `${toDateInput(range.a)}_${toDateInput(range.b)}`
    if (tab === 'purchases') {
      const rows: (string | number)[][] = [['Nomor', 'Tanggal', 'Supplier', 'Status', 'Produk', 'Jumlah', 'Harga Beli', 'Subtotal']]
      for (const p of purchases) for (const i of p.items) rows.push([p.number, formatDateTime(p.date), p.supplierName, p.status === 'void' ? 'Dibatalkan' : 'Selesai', i.name, i.qty, i.unitCost, i.qty * i.unitCost])
      downloadFile(`pembelian_${stamp}.csv`, toCsv(rows))
    } else if (tab === 'activity') {
      const rows: (string | number)[][] = [['Waktu', 'Jenis', 'Aktivitas', 'Referensi']]
      for (const a of activity) rows.push([formatDateTime(a.at), a.kind, a.message, a.ref ?? ''])
      downloadFile(`riwayat-aktivitas_${stamp}.csv`, toCsv(rows))
    } else if (tab === 'movements') {
      const rows: (string | number)[][] = [['Waktu', 'Produk', 'Jenis', 'Perubahan', 'Stok Sebelum', 'Stok Sesudah', 'Referensi', 'Catatan']]
      for (const m of movements) rows.push([formatDateTime(m.createdAt), m.productName, MOVEMENT_LABEL[m.type], m.change, m.before, m.after, m.ref ?? '', m.note ?? ''])
      downloadFile(`pergerakan-stok_${stamp}.csv`, toCsv(rows))
    } else {
      const rows: (string | number)[][] = [['Nomor', 'Waktu', 'Status', 'Metode', 'Produk', 'Jumlah', 'Harga Jual', 'Modal (historis)', 'Subtotal Item', 'Diskon Transaksi', 'Total Transaksi', 'Laba Kotor Item']]
      for (const s of sales) for (const [idx, i] of s.items.entries()) rows.push([s.number, formatDateTime(s.createdAt), s.status === 'void' ? 'Dibatalkan' : 'Selesai', s.payment, i.name, i.qty, i.price, i.cost, i.qty * i.price, idx === 0 ? s.discount : 0, idx === 0 ? s.total : 0, i.qty * (i.price - i.cost)])
      downloadFile(`${tab === 'report' ? 'laporan-penjualan' : 'riwayat-penjualan'}_${stamp}.csv`, toCsv(rows))
    }
    toast('File CSV diunduh')
  }

  const presets: [Preset, string][] = [['today', 'Hari ini'], ['7d', '7 hari'], ['30d', '30 hari'], ['month', 'Bulan ini'], ['all', 'Semua'], ['custom', 'Kustom']]

  return (
    <div className="space-y-4">
      <PageHeader title="Riwayat & Laporan" subtitle="Semua angka dihitung dari transaksi sebenarnya." actions={<Button variant="secondary" icon={<Download className="size-4" />} onClick={exportCsv}>Ekspor CSV</Button>} />

      <Tabs<Tab> value={tab} onChange={changeTab} tabs={[{ id: 'report', label: 'Laporan Penjualan' }, { id: 'sales', label: 'Riwayat Penjualan' }, { id: 'purchases', label: 'Riwayat Pembelian' }, { id: 'movements', label: 'Pergerakan Stok' }, { id: 'activity', label: 'Aktivitas' }]} />

      <Card className="flex flex-wrap items-end gap-3 p-3">
        <div className="flex flex-wrap gap-1.5">{presets.map(([k, l]) => <Chip key={k} active={preset === k} onClick={() => { setPreset(k); setLimit(PAGE) }}>{l}</Chip>)}</div>
        {preset === 'custom' && (
          <div className="flex items-end gap-2">
            <Field label="Dari"><input type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="Sampai"><input type="date" className="input" value={to} min={from} max={toDateInput(new Date())} onChange={(e) => setTo(e.target.value)} /></Field>
          </div>
        )}
        <span className="ml-auto text-xs text-ink-soft">{preset === 'all' ? 'Seluruh riwayat' : `${formatDate(range.a)} – ${formatDate(range.b)}`}</span>
      </Card>

      {tab === 'report' && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Total Omzet', formatRupiah(sum.omzet), 'Setelah diskon'],
              ['Total Transaksi', formatNumber(sum.count), 'Tidak termasuk batal'],
              ['Barang Terjual', formatNumber(sum.items), 'Total unit'],
              ['Estimasi Laba Kotor', formatRupiah(sum.profit), 'Modal historis saat jual'],
            ].map(([k, v, h]) => (
              <Card key={k} className="p-4"><div className="text-xs font-semibold text-ink-soft">{k}</div><div className="mt-1 truncate text-xl font-extrabold">{v}</div><div className="text-xs text-ink-mute">{h}</div></Card>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="p-5 lg:col-span-3">
              <h2 className="mb-3 font-bold">Grafik Penjualan</h2>
              {sum.count === 0 ? <EmptyState title="Tidak ada penjualan" text="Belum ada transaksi pada periode ini." /> : <SalesChart data={chart} showProfit />}
            </Card>
            <Card className="p-5 lg:col-span-2">
              <h2 className="mb-3 font-bold">Produk Terlaris</h2>
              {top.length === 0 ? <EmptyState title="Belum ada data" /> : (
                <>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={top.slice(0, 5)} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                        <CartesianGrid horizontal={false} stroke="#efe8d7" />
                        <XAxis type="number" hide />
                        <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fill: '#55625c' }} tickLine={false} axisLine={false} tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)} />
                        <Tooltip cursor={{ fill: '#f7f3ea' }} formatter={(v) => [`${v} unit`, 'Terjual']} />
                        <Bar dataKey="qty" fill="#1f9a6a" radius={[0, 6, 6, 0]} barSize={16} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </Card>
          </div>
          {top.length > 0 && (
            <Card className="overflow-x-auto p-5">
              <h2 className="mb-3 font-bold">Rincian per Produk</h2>
              <table className="w-full min-w-[32rem] text-sm">
                <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">#</th><th className="pb-2 font-semibold">Produk</th><th className="pb-2 text-right font-semibold">Terjual</th><th className="pb-2 text-right font-semibold">Pendapatan</th><th className="pb-2 text-right font-semibold">Laba Kotor*</th></tr></thead>
                <tbody>{top.slice(0, 15).map((t, i) => <tr key={t.productId} className="border-b border-line/60 last:border-0"><td className="py-2 text-ink-mute">{i + 1}</td><td className="py-2 font-semibold">{t.name}</td><td className="py-2 text-right">{formatNumber(t.qty)}</td><td className="py-2 text-right">{formatRupiah(t.revenue)}</td><td className="py-2 text-right font-semibold text-brand-700">{formatRupiah(t.profit)}</td></tr>)}</tbody>
              </table>
              <p className="mt-2 text-xs text-ink-mute">*Sebelum diskon transaksi. Total laba kotor di kartu atas sudah dikurangi diskon.</p>
            </Card>
          )}
        </>
      )}

      {tab === 'sales' && (
        <Card className="p-2 sm:p-4">
          {sales.length === 0 ? <EmptyState title="Belum ada transaksi" text="Tidak ada penjualan pada periode ini." /> : (
            <ul className="divide-y divide-line">
              {sales.slice(0, limit).map((s) => (
                <li key={s.id} className="py-2.5">
                  <button className="flex w-full items-center gap-3 px-2 text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold">{s.number}</span><Badge>{s.payment}</Badge>{s.status === 'void' && <Badge tone="critical">Dibatalkan</Badge>}{s.demo && <Badge tone="info">Demo</Badge>}</div>
                      <div className="text-xs text-ink-soft">{formatDateTime(s.createdAt)} · {saleItemCount(s)} item</div>
                    </div>
                    <b className={cn('text-sm', s.status === 'void' && 'line-through opacity-50')}>{formatRupiah(s.total)}</b>
                    <ChevronDown className={cn('size-4 text-ink-mute transition', open === s.id && 'rotate-180')} />
                  </button>
                  {open === s.id && (
                    <div className="mx-2 mt-2 rounded-xl bg-cream-50 p-3 ring-1 ring-line">
                      <table className="w-full text-sm"><tbody>
                        {s.items.map((i) => <tr key={i.productId}><td className="py-1">{i.name}</td><td className="py-1 text-right text-ink-soft">{i.qty} × {formatRupiah(i.price)}</td><td className="py-1 text-right font-semibold">{formatRupiah(i.qty * i.price)}</td></tr>)}
                      </tbody></table>
                      <div className="mt-2 space-y-0.5 border-t border-dashed border-line pt-2 text-xs text-ink-soft">
                        {s.discount > 0 && <div className="flex justify-between"><span>Diskon</span><span>-{formatRupiah(s.discount)}</span></div>}
                        <div className="flex justify-between"><span>Laba kotor</span><span>{formatRupiah(saleGrossProfit(s))}</span></div>
                        {s.payment === 'Tunai' && <div className="flex justify-between"><span>Diterima / kembali</span><span>{formatRupiah(s.cashReceived ?? 0)} / {formatRupiah(s.change ?? 0)}</span></div>}
                        {s.status === 'void' && <div>Dibatalkan {s.voidedAt && formatDateTime(s.voidedAt)}{s.voidReason ? ` — ${s.voidReason}` : ''}</div>}
                      </div>
                      <div className="mt-3 flex justify-end gap-2">
                        <Button size="sm" variant="secondary" icon={<ReceiptIcon className="size-4" />} onClick={() => setReceipt(s)}>Struk</Button>
                        {s.status === 'completed' && <Button size="sm" variant="secondary" icon={<Ban className="size-4" />} onClick={() => setVoiding(s)}>Batalkan</Button>}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {sales.length > limit && <div className="pt-3 text-center"><Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>Tampilkan lebih banyak ({sales.length - limit})</Button></div>}
        </Card>
      )}

      {tab === 'purchases' && (
        <Card className="overflow-x-auto p-4">
          {purchases.length === 0 ? <EmptyState title="Belum ada pembelian" text="Tidak ada pembelian pada periode ini." /> : (
            <table className="w-full min-w-[36rem] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">Nomor</th><th className="pb-2 font-semibold">Supplier</th><th className="pb-2 font-semibold">Tanggal</th><th className="pb-2 text-right font-semibold">Item</th><th className="pb-2 text-right font-semibold">Total</th></tr></thead>
              <tbody>
                {purchases.slice(0, limit).map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5"><span className="font-mono text-xs font-bold">{p.number}</span> {p.status === 'void' && <Badge tone="critical">Batal</Badge>}</td>
                    <td className="py-2.5">{p.supplierName}</td>
                    <td className="py-2.5 text-ink-soft">{formatDate(p.date)}</td>
                    <td className="py-2.5 text-right">{p.items.reduce((s, i) => s + i.qty, 0)}</td>
                    <td className={cn('py-2.5 text-right font-bold', p.status === 'void' && 'line-through opacity-50')}>{formatRupiah(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {purchases.length > limit && <div className="pt-3 text-center"><Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>Tampilkan lebih banyak</Button></div>}
        </Card>
      )}

      {tab === 'movements' && (
        <Card className="p-4">
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            <select className="input" value={mvProduct} onChange={(e) => { setMvProduct(e.target.value); setLimit(PAGE) }} aria-label="Filter produk">
              <option value="all">Semua produk</option>
              {state.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="input" value={mvType} onChange={(e) => { setMvType(e.target.value as typeof mvType); setLimit(PAGE) }} aria-label="Filter jenis">
              <option value="all">Semua jenis</option>
              {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((k) => <option key={k} value={k}>{MOVEMENT_LABEL[k]}</option>)}
            </select>
          </div>
          {movements.length === 0 ? <EmptyState title="Tidak ada pergerakan" text="Belum ada pergerakan stok untuk filter ini." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">Waktu</th><th className="pb-2 font-semibold">Produk</th><th className="pb-2 font-semibold">Jenis</th><th className="pb-2 text-right font-semibold">Ubah</th><th className="pb-2 text-right font-semibold">Sebelum → Sesudah</th><th className="pb-2 pl-4 font-semibold">Referensi</th></tr></thead>
                <tbody>
                  {movements.slice(0, limit).map((m) => (
                    <tr key={m.id} className="border-b border-line/60 last:border-0">
                      <td className="whitespace-nowrap py-2 text-xs text-ink-soft">{formatDateTime(m.createdAt)}</td>
                      <td className="py-2 font-semibold">{m.productName}</td>
                      <td className="py-2"><Badge tone={m.change >= 0 ? 'ok' : 'low'}>{MOVEMENT_LABEL[m.type]}</Badge></td>
                      <td className={cn('py-2 text-right font-bold', m.change >= 0 ? 'text-brand-600' : 'text-red-600')}>{m.change > 0 ? '+' : ''}{m.change}</td>
                      <td className="py-2 text-right text-ink-soft">{m.before} → {m.after}</td>
                      <td className="py-2 pl-4 font-mono text-xs text-ink-mute">{m.ref ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {movements.length > limit && <div className="pt-3 text-center"><Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>Tampilkan lebih banyak ({movements.length - limit})</Button></div>}
        </Card>
      )}

      {tab === 'activity' && (
        <Card className="p-4">
          {activity.length === 0 ? <EmptyState title="Belum ada aktivitas" text="Aktivitas pada periode ini akan tampil di sini." /> : (
            <ul className="divide-y divide-line">
              {activity.slice(0, limit).map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div className="flex min-w-0 items-start gap-2"><Badge>{a.kind}</Badge><span>{a.message}</span></div>
                  <span className="shrink-0 text-xs text-ink-mute">{formatDateTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
          {activity.length > limit && <div className="pt-3 text-center"><Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + PAGE)}>Tampilkan lebih banyak</Button></div>}
        </Card>
      )}

      <ReceiptModal sale={receipt} settings={state.settings} onClose={() => setReceipt(null)} />
      <ConfirmDialog
        open={!!voiding}
        danger
        title="Batalkan transaksi?"
        message={<><p>Stok barang pada {voiding?.number} akan dikembalikan ke rak dan transaksi dikeluarkan dari laporan.</p><input className="input mt-3" placeholder="Alasan pembatalan (opsional)" value={reason} onChange={(e) => setReason(e.target.value)} /></>}
        confirmLabel="Ya, batalkan"
        onConfirm={doVoid}
        onClose={() => setVoiding(null)}
      />
    </div>
  )
}
