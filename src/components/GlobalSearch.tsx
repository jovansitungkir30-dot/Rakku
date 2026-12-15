import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Receipt, Search } from 'lucide-react'
import { Modal } from './ui.tsx'
import { ProductArt } from './ProductArt.tsx'
import { useStore } from '../store/StoreContext.tsx'
import { formatDateTime, formatRupiah } from '../lib/format.ts'

export function GlobalSearch() {
  const { state } = useStore()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { if (!open) setQ('') }, [open])

  const n = q.trim().toLowerCase()
  const products = useMemo(
    () => (n ? state.products.filter((p) => p.name.toLowerCase().includes(n) || p.sku.toLowerCase().includes(n) || (p.barcode ?? '').includes(n)).slice(0, 6) : []),
    [state.products, n],
  )
  const sales = useMemo(
    () => (n ? [...state.sales].reverse().filter((s) => s.number.toLowerCase().includes(n)).slice(0, 5) : []),
    [state.sales, n],
  )
  const catById = new Map(state.categories.map((c) => [c.id, c]))
  const go = (to: string) => { setOpen(false); nav(to) }

  return (
    <>
      <button onClick={() => setOpen(true)} data-tip="Cari (Ctrl+K)" aria-label="Pencarian global" className="grid size-10 place-items-center rounded-xl border border-line bg-white text-ink-soft transition hover:bg-cream-100">
        <Search className="size-[18px]" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} size="md" title="Cari produk atau transaksi">
        <input autoFocus className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nama produk, SKU, barcode, atau nomor transaksi (TRX-…)" aria-label="Kata kunci" />
        <div className="mt-4 space-y-4">
          {!n && <p className="text-sm text-ink-soft">Ketik untuk mencari. Tips: tekan Ctrl+K kapan saja.</p>}
          {n && products.length === 0 && sales.length === 0 && <p className="text-sm text-ink-soft">Tidak ada hasil untuk "{q}".</p>}
          {products.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-mute">Produk</div>
              {products.map((p) => (
                <button key={p.id} onClick={() => go(`/produk?q=${encodeURIComponent(p.name)}`)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-cream-100">
                  <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={36} />
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{p.name}</div><div className="text-xs text-ink-soft">{p.sku} · stok {p.stock} {p.unit}</div></div>
                  <span className="text-sm font-bold">{formatRupiah(p.price)}</span>
                </button>
              ))}
            </div>
          )}
          {sales.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-mute">Transaksi</div>
              {sales.map((s) => (
                <button key={s.id} onClick={() => go(`/laporan?trx=${s.number}`)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-cream-100">
                  <span className="grid size-9 place-items-center rounded-lg bg-sky-50 text-sky-600"><Receipt className="size-4" /></span>
                  <div className="min-w-0 flex-1"><div className="font-mono text-xs font-bold">{s.number}</div><div className="text-xs text-ink-soft">{formatDateTime(s.createdAt)} · {s.payment}</div></div>
                  <span className="text-sm font-bold">{formatRupiah(s.total)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}
