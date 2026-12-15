import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, Pencil, PackagePlus, SlidersHorizontal } from 'lucide-react'
import { AnimatedNumber, Badge, Button, Modal, NumberInput, StatusBadge } from './ui.tsx'
import { ProductArt } from './ProductArt.tsx'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { stockStatus } from '../lib/calc.ts'
import { formatDateTime, formatRupiah } from '../lib/format.ts'
import type { MovementType } from '../lib/types.ts'

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  initial: 'Stok Awal',
  in: 'Barang Masuk',
  sale: 'Barang Terjual',
  adjustment: 'Penyesuaian Stok',
  void_sale: 'Pembatalan Penjualan',
  void_purchase: 'Pembatalan Pembelian',
  disposal: 'Dikeluarkan dari Stok',
}

export function ProductDetail({ productId, onClose, onEdit }: { productId: string | null; onClose: () => void; onEdit?: (id: string) => void }) {
  const { state, adjustStock } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [adjusting, setAdjusting] = useState(false)
  const [newStock, setNewStock] = useState<number | ''>('')
  const [note, setNote] = useState('')
  const p = state.products.find((x) => x.id === productId)
  const cat = state.categories.find((c) => c.id === p?.categoryId)
  const moves = useMemo(
    () => (p ? state.movements.filter((m) => m.productId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20) : []),
    [state.movements, p],
  )
  const close = () => { setAdjusting(false); onClose() }

  function saveAdjust() {
    if (!p) return
    if (newStock === '') return toast('Isi jumlah stok hasil hitung fisik', 'error')
    const r = adjustStock(p.id, newStock, note)
    if (!r.ok) return toast(r.error, 'error')
    toast(`Stok ${p.name} disesuaikan menjadi ${newStock} ${p.unit}`)
    setAdjusting(false); setNote(''); setNewStock('')
  }

  return (
    <Modal open={!!p} onClose={close} size="lg" title="Detail Produk">
      {p && (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="grid size-28 shrink-0 place-items-center rounded-2xl bg-cream-50 ring-1 ring-line">
              <ProductArt name={p.name} kind={cat?.kind ?? 'box'} image={p.image} size={84} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold">{p.name}</h3>
                {!p.active && <Badge>Nonaktif</Badge>}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                <span className="rounded bg-cream-100 px-1.5 py-0.5 font-mono">{p.sku}</span>
                <span>{cat?.name ?? '—'}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="text-3xl font-extrabold"><AnimatedNumber value={p.stock} /> <span className="text-sm font-semibold text-ink-soft">{p.unit}</span></div>
                <StatusBadge status={stockStatus(p.stock, p.minStock)} />
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Harga Jual', formatRupiah(p.price)],
              ['Harga Modal', formatRupiah(p.cost)],
              ['Laba / unit', formatRupiah(p.price - p.cost)],
              ['Minimum Stok', `${p.minStock} ${p.unit}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-cream-50 p-3 ring-1 ring-line">
                <dt className="text-[11px] font-semibold text-ink-mute">{k}</dt>
                <dd className="mt-0.5 text-sm font-bold">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap gap-2">
            <Button icon={<PackagePlus className="size-4" />} onClick={() => { close(); nav(`/pembelian?produk=${p.id}`) }}>Tambah Stok (Pembelian)</Button>
            <Button variant="secondary" icon={<SlidersHorizontal className="size-4" />} onClick={() => { setAdjusting((a) => !a); setNewStock(p.stock) }}>Sesuaikan Stok</Button>
            {onEdit && <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => { close(); onEdit(p.id) }}>Edit Produk</Button>}
          </div>

          {adjusting && (
            <div className="grid gap-3 rounded-xl border border-brand-200 bg-brand-50/50 p-4 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
              <label className="block"><span className="mb-1 block text-xs font-semibold text-ink-soft">Stok hasil hitung fisik</span><NumberInput value={newStock} onChange={setNewStock} /></label>
              <label className="block"><span className="mb-1 block text-xs font-semibold text-ink-soft">Alasan (opsional)</span><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="cth. barang rusak / stok opname" /></label>
              <Button onClick={saveAdjust}>Simpan</Button>
            </div>
          )}

          <div>
            <h4 className="mb-2 text-sm font-bold">Riwayat Pergerakan Stok</h4>
            {moves.length === 0 ? <p className="text-sm text-ink-soft">Belum ada pergerakan stok.</p> : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {moves.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-3.5 py-2.5">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full ${m.change >= 0 ? 'bg-brand-50 text-brand-600' : 'bg-red-soft text-red-600'}`}>
                      {m.change >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{MOVEMENT_LABEL[m.type]}{m.ref && <span className="ml-1.5 font-mono text-xs font-normal text-ink-mute">{m.ref}</span>}</div>
                      <div className="text-xs text-ink-soft">{formatDateTime(m.createdAt)}{m.note ? ` · ${m.note}` : ''}</div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-bold ${m.change >= 0 ? 'text-brand-600' : 'text-red-600'}`}>{m.change > 0 ? '+' : ''}{m.change}</div>
                      <div className="text-[11px] text-ink-mute">{m.before} → {m.after}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
