import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, PageHeader, SearchInput, StatusBadge } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { ProductForm } from '../components/ProductForm.tsx'
import { ProductDetail } from '../components/ProductDetail.tsx'
import { stockStatus } from '../lib/calc.ts'
import { formatRupiah } from '../lib/format.ts'
import type { Product } from '../lib/types.ts'

type SortKey = 'name' | 'price' | 'stock'

export function CatalogPage() {
  const { state, deleteProduct } = useStore()
  const toast = useToast()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [cat, setCat] = useState('all')
  const [state2, setState2] = useState<'all' | 'active' | 'inactive'>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [form, setForm] = useState<{ open: boolean; product: Product | null }>({ open: false, product: null })
  const [detail, setDetail] = useState<string | null>(null)
  const [del, setDel] = useState<Product | null>(null)

  const catById = useMemo(() => new Map(state.categories.map((c) => [c.id, c])), [state.categories])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = state.products.filter(
      (p) =>
        (cat === 'all' || p.categoryId === cat) &&
        (state2 === 'all' || (state2 === 'active') === p.active) &&
        (!needle || p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle)),
    )
    return list.sort((a, b) => {
      const r = sort.key === 'name' ? a.name.localeCompare(b.name, 'id') : a[sort.key] - b[sort.key]
      return r * sort.dir
    })
  }, [state.products, q, cat, state2, sort])

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: 1 }))
  const sortHead = (k: SortKey, children: string, right?: boolean) => (
    <th key={k} className={`pb-2 font-semibold ${right ? 'text-right' : 'text-left'}`}>
      <button onClick={() => toggleSort(k)} className={`inline-flex items-center gap-1 hover:text-ink ${sort.key === k ? 'text-brand-700' : ''}`}>
        {children}
        {sort.key === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  )

  function confirmDelete() {
    if (!del) return
    const r = deleteProduct(del.id)
    if (r.ok) toast(`"${del.name}" dihapus dari katalog & rak`)
    else toast(r.error, 'error')
  }

  const actions = (p: Product) => (
    <div className="flex justify-end gap-0.5">
      <IconButton tip="Detail" onClick={() => setDetail(p.id)}><Eye className="size-4" /></IconButton>
      <IconButton tip="Edit" onClick={() => setForm({ open: true, product: p })}><Pencil className="size-4" /></IconButton>
      <IconButton tip="Hapus" className="hover:bg-red-soft hover:text-red-600" onClick={() => setDel(p)}><Trash2 className="size-4" /></IconButton>
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Katalog Produk"
        subtitle={`${state.products.length} produk terdaftar`}
        pose="cek-harga"
        say="Cek harga dan stok semua barang di sini, atau pindai barcode-nya."
        actions={<Button icon={<Plus className="size-4" />} onClick={() => setForm({ open: true, product: null })}>Tambah Produk</Button>}
      />

      <Card className="mb-4 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_12rem]">
        <SearchInput value={q} onChange={setQ} placeholder="Cari nama atau SKU…" />
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori">
          <option value="all">Semua kategori</option>
          {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input" value={state2} onChange={(e) => setState2(e.target.value as typeof state2)} aria-label="Filter status">
          <option value="all">Semua status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
        </select>
        <select className="input" value={`${sort.key}:${sort.dir}`} onChange={(e) => { const [k, d] = e.target.value.split(':'); setSort({ key: k as SortKey, dir: Number(d) as 1 | -1 }) }} aria-label="Urutkan">
          <option value="name:1">Nama A → Z</option>
          <option value="name:-1">Nama Z → A</option>
          <option value="price:1">Harga termurah</option>
          <option value="price:-1">Harga termahal</option>
          <option value="stock:1">Stok tersedikit</option>
          <option value="stock:-1">Stok terbanyak</option>
        </select>
      </Card>

      {rows.length === 0 ? (
        <Card><EmptyState title={state.products.length ? 'Produk tidak ditemukan' : 'Katalog masih kosong'} text={state.products.length ? 'Ubah kata kunci atau filter pencarian.' : 'Tambahkan produk pertama warung Anda.'} action={<Button icon={<Plus className="size-4" />} onClick={() => setForm({ open: true, product: null })}>Tambah Produk</Button>} /></Card>
      ) : (
        <>
          <Card className="hidden overflow-x-auto p-4 md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-ink-mute">
                  {sortHead('name', 'Produk')}
                  <th className="pb-2 text-left font-semibold">Kategori</th>
                  {sortHead('price', 'Harga Jual', true)}
                  <th className="pb-2 text-right font-semibold">Modal</th>
                  {sortHead('stock', 'Stok', true)}
                  <th className="pb-2 pl-4 text-left font-semibold">Status</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-0 hover:bg-cream-50">
                    <td className="py-2.5">
                      <div className="flex items-center gap-3">
                        <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={40} />
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{p.name}</div>
                          <div className="font-mono text-[11px] text-ink-mute">{p.sku}</div>
                        </div>
                        {!p.active && <Badge>Nonaktif</Badge>}
                      </div>
                    </td>
                    <td className="py-2.5 text-ink-soft">{catById.get(p.categoryId)?.name}</td>
                    <td className="py-2.5 text-right font-semibold">{formatRupiah(p.price)}</td>
                    <td className="py-2.5 text-right text-ink-soft">{formatRupiah(p.cost)}</td>
                    <td className="py-2.5 text-right font-bold">{p.stock} <span className="text-xs font-normal text-ink-mute">{p.unit}</span></td>
                    <td className="py-2.5 pl-4"><StatusBadge status={stockStatus(p.stock, p.minStock)} /></td>
                    <td className="py-2.5">{actions(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="space-y-2.5 md:hidden">
            {rows.map((p) => (
              <Card key={p.id} className="p-3.5">
                <div className="flex gap-3">
                  <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={52} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{p.name}</div>
                    <div className="text-[11px] text-ink-mute"><span className="font-mono">{p.sku}</span> · {catById.get(p.categoryId)?.name}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">{formatRupiah(p.price)}</span>
                      <StatusBadge status={stockStatus(p.stock, p.minStock)} />
                      {!p.active && <Badge>Nonaktif</Badge>}
                    </div>
                  </div>
                  <div className="text-right"><div className="text-lg font-extrabold">{p.stock}</div><div className="text-[11px] text-ink-mute">{p.unit}</div></div>
                </div>
                <div className="mt-2 border-t border-line pt-1.5">{actions(p)}</div>
              </Card>
            ))}
          </div>
        </>
      )}

      <ProductForm open={form.open} product={form.product} onClose={() => setForm({ open: false, product: null })} />
      <ProductDetail productId={detail} onClose={() => setDetail(null)} onEdit={(id) => setForm({ open: true, product: state.products.find((p) => p.id === id) ?? null })} />
      <ConfirmDialog
        open={!!del}
        danger
        title="Hapus produk?"
        message={<>"{del?.name}" akan dihapus dari katalog dan rak. Riwayat transaksi lama tetap tersimpan.</>}
        confirmLabel="Ya, hapus"
        onConfirm={confirmDelete}
        onClose={() => setDel(null)}
      />
    </div>
  )
}
