import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, ClipboardList, Info } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, EmptyState, Field, NumberInput, PageHeader } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { buildRestock } from '../lib/restock.ts'
import type { RestockPriority } from '../lib/restock.ts'
import { formatRupiah } from '../lib/format.ts'

const P_META: Record<RestockPriority, { label: string; tone: 'critical' | 'low' | 'neutral' }> = {
  urgent: { label: 'Segera', tone: 'critical' },
  soon: { label: 'Dalam beberapa hari', tone: 'low' },
  watch: { label: 'Pantau', tone: 'neutral' },
}

export function RestockPage() {
  const { state, updateSettings } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<'all' | RestockPriority>('all')
  const recs = useMemo(() => buildRestock(state), [state])
  const shown = recs.filter((r) => filter === 'all' || r.priority === filter)
  const catById = new Map(state.categories.map((c) => [c.id, c]))
  const count = (p: RestockPriority) => recs.filter((r) => r.priority === p).length

  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const go = (ids: string[]) => {
    const lines = recs.filter((r) => ids.includes(r.product.id)).map((r) => ({ productId: r.product.id, qty: r.qtyMin }))
    if (!lines.length) return toast('Pilih produk terlebih dahulu', 'warn')
    nav('/pembelian', { state: { lines } })
  }
  const est = (ids: string[]) => recs.filter((r) => ids.includes(r.product.id)).reduce((s, r) => s + r.qtyMin * r.product.cost, 0)
  const setNum = (k: 'coverDays' | 'leadDays', v: number | '') => {
    if (v !== '' && v >= 0 && v <= 60) updateSettings({ [k]: v })
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Rekomendasi Restok" subtitle="Dihitung dari stok, minimum stok, dan rata-rata penjualan 14 hari terakhir (berbasis aturan, bukan AI)." pose="kerjo-dulu" say="Kerjo dulu! Ini daftar barang yang perlu dibeli sebelum kehabisan." />

      <Card className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_2fr] sm:items-end">
        <Field label="Cakupan kebutuhan (hari)"><NumberInput value={state.settings.coverDays} onChange={(v) => setNum('coverDays', v)} /></Field>
        <Field label="Waktu tunggu supplier (hari)"><NumberInput value={state.settings.leadDays} onChange={(v) => setNum('leadDays', v)} /></Field>
        <p className="flex gap-2 text-xs text-ink-soft">
          <Info className="mt-0.5 size-4 shrink-0 text-brand-600" />
          Jumlah beli = rata-rata terjual per hari × (cakupan + waktu tunggu) − stok sekarang. Rentang atas ditambah 10% sebagai penyangga.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'urgent', 'soon', 'watch'] as const).map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${filter === k ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink-soft'}`}>
            {k === 'all' ? `Semua (${recs.length})` : `${P_META[k].label} (${count(k)})`}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" disabled={!count('urgent')} onClick={() => go(recs.filter((r) => r.priority === 'urgent').map((r) => r.product.id))}>Beli semua yang mendesak</Button>
          <Button size="sm" disabled={picked.size === 0} icon={<ClipboardList className="size-4" />} onClick={() => go([...picked])}>Buat Pembelian ({picked.size})</Button>
        </div>
      </div>
      {picked.size > 0 && <p className="text-xs text-ink-soft">Perkiraan biaya {picked.size} produk terpilih: <b>{formatRupiah(est([...picked]))}</b> (jumlah minimum × modal saat ini).</p>}

      {shown.length === 0 ? (
        <Card><EmptyState pose="beres" title="Tidak ada rekomendasi" text="Semua stok cukup untuk kebutuhan beberapa hari ke depan." /></Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {shown.map((r) => {
            const p = r.product
            return (
              <Card key={p.id} className="p-4">
                <div className="flex gap-3">
                  <input type="checkbox" aria-label={`Pilih ${p.name}`} className="mt-1 size-4 accent-brand-600" checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                  <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{p.name}</h3>
                      <Badge tone={P_META[r.priority].tone}>{P_META[r.priority].label}</Badge>
                    </div>
                    <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                      <div><dt className="text-ink-mute">Stok sekarang</dt><dd className="font-bold">{p.stock} {p.unit}</dd></div>
                      <div><dt className="text-ink-mute">Rata-rata terjual</dt><dd className="font-bold">{r.avgDaily.toFixed(1)}/hari</dd></div>
                      <div><dt className="text-ink-mute">Perkiraan habis</dt><dd className="flex items-center gap-1 font-bold"><CalendarClock className="size-3" />{r.daysLeft === null ? '—' : r.daysLeft < 1 ? 'hari ini' : `${Math.floor(r.daysLeft)} hari`}</dd></div>
                    </dl>
                    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{r.reason}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2">
                      <span className="text-sm font-bold text-brand-800">Pertimbangkan beli {r.qtyMin}{r.qtyMax > r.qtyMin ? `–${r.qtyMax}` : ''} {p.unit}</span>
                      <Button size="sm" onClick={() => go([p.id])}>Buat Pembelian</Button>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
