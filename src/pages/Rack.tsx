import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Boxes, GripVertical, LayoutGrid, Minus, MoveRight, PackageX, Pencil, Plus, Trash2, Wand2 } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { AnimatedNumber, Badge, Button, Chip, ConfirmDialog, EmptyState, Field, IconButton, Modal, NumberInput, PageHeader, SearchInput, cn } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { ProductDetail } from '../components/ProductDetail.tsx'
import { ProductForm } from '../components/ProductForm.tsx'
import { filledSlots, stockStatus } from '../lib/calc.ts'
import { formatRupiah } from '../lib/format.ts'
import { MAX_LEVELS, SLOTS_PER_LEVEL, productAt } from '../lib/ops.ts'
import { seenStock } from '../lib/seen.ts'
import type { Category, Product, Shelf, StockStatus } from '../lib/types.ts'

const SLOTS = 6
const WOOD = 'bg-gradient-to-b from-[#d3b27a] via-[#c4a068] to-[#b48f58]'
const PLANK = 'h-3.5 bg-gradient-to-b from-[#dcc08a] via-[#caa56d] to-[#a98450] shadow-[0_3px_5px_rgb(90_60_20/0.3)]'

const CELL_TINT: Record<StockStatus, string> = {
  ok: '',
  low: 'bg-amber-soft/50',
  critical: 'bg-red-soft/60',
  out: 'bg-red-soft/40',
}

/* ------------------------------------------------------------------ sel produk */

function RackCell({ product, cat, dim, edit, onOpen, onMove, onShift }: {
  product: Product
  cat: Category
  dim: boolean
  edit: boolean
  onOpen: () => void
  onMove: () => void
  onShift: (dir: -1 | 1) => void
}) {
  const [shown, setShown] = useState(() => seenStock.get(product.id) ?? product.stock)
  const [delta, setDelta] = useState(0)

  useEffect(() => {
    if (shown === product.stock) return
    const d = product.stock - shown
    const t1 = setTimeout(() => {
      setShown(product.stock)
      seenStock.set(product.id, product.stock)
      setDelta(d)
    }, 450)
    const t2 = setTimeout(() => setDelta(0), 2400)
    return () => { clearTimeout(t1); clearTimeout(t2) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.stock])
  useEffect(() => { seenStock.set(product.id, shown) }, [product.id, shown])

  const status = stockStatus(shown, product.minStock)
  const filled = filledSlots(shown, product.minStock, SLOTS)
  const accent = { ok: 'text-brand-700', low: 'text-amber-700', critical: 'text-red-600', out: 'text-red-700' }[status]

  return (
    <div
      className={cn('group relative flex min-w-0 flex-col transition-opacity', dim && 'opacity-25', edit && 'cursor-grab active:cursor-grabbing')}
      draggable={edit}
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', product.id); e.dataTransfer.effectAllowed = 'move' }}
    >
      {edit && (
        <div className="absolute inset-x-1 top-1 z-20 flex items-center justify-between rounded-lg bg-white/90 px-0.5 py-0.5 shadow-soft">
          <IconButton tip="Geser kiri" className="size-7" onClick={() => onShift(-1)}><ArrowLeft className="size-3.5" /></IconButton>
          <GripVertical className="size-4 text-ink-mute" aria-hidden />
          <IconButton tip="Pindahkan ke…" className="size-7" onClick={onMove}><MoveRight className="size-3.5" /></IconButton>
          <IconButton tip="Geser kanan" className="size-7" onClick={() => onShift(1)}><ArrowRight className="size-3.5" /></IconButton>
        </div>
      )}
      <button
        onClick={onOpen}
        aria-label={`${product.name}, stok ${product.stock} ${product.unit}`}
        className={cn('flex flex-1 flex-col text-left outline-none transition focus-visible:bg-white/60', !product.active && 'opacity-60')}
      >
        <div className={cn('relative flex h-28 items-end justify-center px-2 pt-2 transition group-hover:brightness-95', CELL_TINT[status])}>
          {status === 'out' ? (
            <div className="mb-1 flex h-16 w-full max-w-[7rem] flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed border-red-300 bg-white/60">
              <PackageX className="size-5 text-red-400" />
              <span className="text-[10px] font-bold uppercase tracking-wide text-red-500">Kosong</span>
            </div>
          ) : (
            <div className="mb-px grid grid-cols-3 items-end gap-x-1.5 gap-y-0.5">
              {Array.from({ length: SLOTS }, (_, i) => {
                const on = i < filled
                return (
                  <div key={i} className="relative size-9">
                    <div className="absolute inset-0 rounded-md border border-dashed border-cream-300/80" />
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div
                          key="item"
                          className="absolute inset-0"
                          initial={{ opacity: 0, y: -22, scale: 0.6 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -18, scale: 0.5, rotate: 8 }}
                          transition={{ type: 'spring', damping: 16, stiffness: 260, delay: Math.abs(i - filled) * 0.03 }}
                        >
                          <ProductArt name={product.name} kind={cat.kind} image={product.image} size={36} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          )}
          <AnimatePresence>
            {delta !== 0 && (
              <motion.span
                key={delta}
                initial={{ opacity: 0, y: 6, scale: 0.8 }}
                animate={{ opacity: 1, y: -4, scale: 1 }}
                exit={{ opacity: 0, y: -14 }}
                className={cn('absolute right-2 top-1 z-10 rounded-full px-2 py-0.5 text-xs font-extrabold shadow-soft', delta > 0 ? 'bg-brand-600 text-white' : 'bg-red-500 text-white')}
              >
                {delta > 0 ? '+' : ''}{delta}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className={PLANK} />
        <div className="flex flex-1 flex-col gap-1 px-2.5 pb-3 pt-2 group-hover:bg-white/50">
          <div className="line-clamp-2 min-h-[2rem] text-xs font-bold leading-4">{product.name}</div>
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-[11px] text-ink-soft">{formatRupiah(product.price)}</span>
            <span className={cn('text-sm font-extrabold', accent)}>
              <AnimatedNumber value={shown} /> <span className="text-[10px] font-semibold text-ink-mute">{product.unit}</span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-cream-200">
            <motion.div
              className={cn('h-full rounded-full', { ok: 'bg-brand-500', low: 'bg-amber-400', critical: 'bg-red-400', out: 'bg-red-600' }[status])}
              animate={{ width: `${Math.min(100, (shown / Math.max(product.minStock * 3, 1)) * 100)}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
          <div className="h-5">
            {status === 'low' && <span className="pulse-amber inline-block rounded-full bg-amber-soft px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-300">Stok Menipis</span>}
            {status === 'critical' && <span className="blink-red inline-block rounded-full bg-red-soft px-2 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-300">Segera Restok</span>}
            {status === 'out' && <span className="inline-block rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">Stok Habis</span>}
            {status === 'ok' && !product.active && <span className="inline-block rounded-full bg-cream-200 px-2 py-0.5 text-[10px] font-bold text-ink-soft">Nonaktif</span>}
          </div>
        </div>
      </button>
    </div>
  )
}

function EmptySlot({ edit, onClick }: { edit: boolean; onClick: () => void }) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="flex h-28 items-center justify-center px-2">
        {edit && (
          <button onClick={onClick} className="flex h-20 w-full max-w-[8rem] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-300 bg-white/50 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50">
            <Plus className="size-4" />Slot kosong
          </button>
        )}
      </div>
      <div className={PLANK} />
      <div className="flex-1" />
    </div>
  )
}

/* ------------------------------------------------------------------ dialog */

function ShelfForm({ open, shelf, onClose }: { open: boolean; shelf: Shelf | null; onClose: () => void }) {
  const { state, addShelf, updateShelf } = useStore()
  const toast = useToast()
  const [name, setName] = useState('')
  const [cat, setCat] = useState('')
  const [levels, setLevels] = useState<number | ''>(2)
  useEffect(() => {
    if (!open) return
    setName(shelf?.name ?? '')
    setCat(shelf?.categoryId ?? '')
    setLevels(shelf?.levels ?? 2)
  }, [open, shelf])
  function save() {
    if (levels === '') return toast('Isi jumlah tingkat', 'error')
    const r = shelf ? updateShelf(shelf.id, { name, categoryId: cat || null, levels }) : addShelf(name, cat || null, levels)
    if (!r.ok) return toast(r.error, 'error')
    toast(shelf ? 'Rak diperbarui' : `Rak "${name.trim()}" dibuat`)
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} size="sm" title={shelf ? 'Ubah Rak' : 'Rak Baru'} footer={<><Button variant="secondary" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="space-y-3">
        <Field label="Nama Rak *"><input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="cth. Rak Depan Kasir" maxLength={40} /></Field>
        <Field label="Kelompok Kategori" hint="Rak dikelompokkan di bawah kategori ini. Produk baru dari kategori ini otomatis masuk ke rak tersebut.">
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Umum (campur)</option>
            {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label={`Jumlah Tingkat (1–${MAX_LEVELS})`} hint={`Tiap tingkat memuat ${SLOTS_PER_LEVEL} produk.`}><NumberInput value={levels} onChange={setLevels} /></Field>
      </div>
    </Modal>
  )
}

function DeleteShelf({ shelf, onClose }: { shelf: Shelf | null; onClose: () => void }) {
  const { state, deleteShelf } = useStore()
  const toast = useToast()
  const [dest, setDest] = useState('')
  const inside = shelf ? state.products.filter((p) => p.shelfId === shelf.id) : []
  const options = shelf ? state.shelves.filter((s) => s.id !== shelf.id) : []
  const freeOf = (s: Shelf) => s.levels * SLOTS_PER_LEVEL - state.products.filter((p) => p.shelfId === s.id).length
  useEffect(() => setDest(''), [shelf])
  function go() {
    if (!shelf) return
    const r = deleteShelf(shelf.id, inside.length ? (dest === '' ? undefined : dest === '__none' ? null : dest) : undefined)
    if (!r.ok) return toast(r.error, 'error')
    toast(`Rak "${shelf.name}" dihapus`)
    onClose()
  }
  return (
    <Modal
      open={!!shelf}
      onClose={onClose}
      size="sm"
      title="Hapus Rak?"
      footer={<><Button variant="secondary" onClick={onClose}>Batal</Button><Button variant="danger" onClick={go} disabled={inside.length > 0 && dest === ''}>Hapus Rak</Button></>}
    >
      {shelf && (
        <div className="space-y-3 text-sm">
          {inside.length === 0 ? <p>Rak "{shelf.name}" kosong dan akan dihapus.</p> : (
            <>
              <p>Rak "{shelf.name}" masih berisi <b>{inside.length} produk</b>. Pilih ke mana produk dipindahkan. Data produk dan stok tidak berubah.</p>
              <select className="input" value={dest} onChange={(e) => setDest(e.target.value)} aria-label="Tujuan pemindahan">
                <option value="">Pilih tujuan…</option>
                {options.map((s) => <option key={s.id} value={s.id} disabled={freeOf(s) < inside.length}>{s.name} (slot kosong {freeOf(s)})</option>)}
                <option value="__none">Lepas ke "Belum ditempatkan"</option>
              </select>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

function MoveDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { state, placeProduct } = useStore()
  const toast = useToast()
  const [shelfId, setShelfId] = useState('')
  const [level, setLevel] = useState(0)
  const [pos, setPos] = useState(0)
  useEffect(() => {
    if (!product) return
    setShelfId(product.shelfId ?? state.shelves[0]?.id ?? '')
    setLevel(product.shelfLevel ?? 0)
    setPos(product.shelfPos ?? 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product])
  const shelf = state.shelves.find((s) => s.id === shelfId)
  const occupant = shelf ? productAt(state, shelf.id, level, pos) : undefined
  function go(to: string | null) {
    if (!product) return
    const r = placeProduct(product.id, to, level, pos)
    if (!r.ok) return toast(r.error, 'error')
    toast(to ? `"${product.name}" dipindahkan` : `"${product.name}" dilepas dari rak`)
    onClose()
  }
  return (
    <Modal open={!!product} onClose={onClose} size="sm" title="Pindahkan Produk" footer={<>{product?.shelfId && <Button variant="ghost" onClick={() => go(null)}>Lepas dari rak</Button>}<Button variant="secondary" onClick={onClose}>Batal</Button><Button onClick={() => go(shelfId || null)} disabled={!shelf}>Pindahkan</Button></>}>
      {product && (
        <div className="space-y-3">
          <p className="text-sm font-semibold">{product.name}</p>
          <Field label="Rak">
            <select className="input" value={shelfId} onChange={(e) => { setShelfId(e.target.value); setLevel(0); setPos(0) }}>
              {state.shelves.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          {shelf && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tingkat"><select className="input" value={level} onChange={(e) => setLevel(Number(e.target.value))}>{Array.from({ length: shelf.levels }, (_, i) => <option key={i} value={i}>Tingkat {i + 1}</option>)}</select></Field>
              <Field label="Posisi"><select className="input" value={pos} onChange={(e) => setPos(Number(e.target.value))}>{Array.from({ length: SLOTS_PER_LEVEL }, (_, i) => <option key={i} value={i}>Slot {i + 1}</option>)}</select></Field>
            </div>
          )}
          {occupant && occupant.id !== product.id && <p className="rounded-lg bg-amber-soft px-3 py-2 text-xs font-medium text-amber-800">Slot ini terisi "{occupant.name}". Keduanya akan bertukar tempat.</p>}
        </div>
      )}
    </Modal>
  )
}

function PlaceDialog({ slot, onClose }: { slot: { shelf: Shelf; level: number; pos: number } | null; onClose: () => void }) {
  const { state, placeProduct } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  useEffect(() => setQ(''), [slot])
  const list = useMemo(() => {
    const n = q.trim().toLowerCase()
    return state.products.filter((p) => !n || p.name.toLowerCase().includes(n)).sort((a, b) => Number(!!a.shelfId) - Number(!!b.shelfId) || a.name.localeCompare(b.name, 'id')).slice(0, 30)
  }, [state.products, q])
  const shelfName = (id?: string | null) => state.shelves.find((s) => s.id === id)?.name
  return (
    <Modal open={!!slot} onClose={onClose} size="sm" title={slot ? `Isi ${slot.shelf.name} · Tingkat ${slot.level + 1}` : ''}>
      <SearchInput value={q} onChange={setQ} placeholder="Cari produk…" className="mb-3" />
      <ul className="space-y-1">
        {list.map((p) => (
          <li key={p.id}>
            <button
              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-cream-100"
              onClick={() => { const r = placeProduct(p.id, slot!.shelf.id, slot!.level, slot!.pos); if (!r.ok) return toast(r.error, 'error'); toast(`"${p.name}" ditempatkan di rak`); onClose() }}
            >
              <span className="min-w-0 truncate font-semibold">{p.name}</span>
              <span className="shrink-0 text-xs text-ink-mute">{p.shelfId ? shelfName(p.shelfId) : 'Belum ditempatkan'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

/* ------------------------------------------------------------------ halaman */

export function RackPage() {
  const { state, placeProduct, autoLayout, updateShelf } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('all')
  const [only, setOnly] = useState<'all' | 'restock'>('all')
  const [group, setGroup] = useState(true)
  const [edit, setEdit] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [shelfForm, setShelfForm] = useState<{ open: boolean; shelf: Shelf | null }>({ open: false, shelf: null })
  const [delShelf, setDelShelf] = useState<Shelf | null>(null)
  const [moving, setMoving] = useState<Product | null>(null)
  const [placing, setPlacing] = useState<{ shelf: Shelf; level: number; pos: number } | null>(null)
  const [confirmAuto, setConfirmAuto] = useState(false)

  const catById = useMemo(() => new Map(state.categories.map((c) => [c.id, c])), [state.categories])
  const needle = q.trim().toLowerCase()
  const matches = (p: Product) =>
    (cat === 'all' || p.categoryId === cat) &&
    (!needle || p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle) || (p.barcode ?? '').includes(needle)) &&
    (only === 'all' || p.stock <= p.minStock)
  const filtering = cat !== 'all' || !!needle || only !== 'all'

  const unplaced = state.products.filter((p) => !p.shelfId)
  const counts = useMemo(() => {
    const c = { ok: 0, low: 0, critical: 0, out: 0 }
    for (const p of state.products) c[stockStatus(p.stock, p.minStock)]++
    return c
  }, [state.products])

  const shelves = useMemo(
    () => state.shelves.filter((s) => cat === 'all' || s.categoryId === cat || state.products.some((p) => p.shelfId === s.id && p.categoryId === cat)),
    [state.shelves, state.products, cat],
  )
  const groups = useMemo(() => {
    if (!group) return [{ id: 'all', name: '', shelves }]
    const out: { id: string; name: string; shelves: Shelf[] }[] = []
    for (const c of state.categories) {
      const list = shelves.filter((s) => s.categoryId === c.id)
      if (list.length) out.push({ id: c.id, name: c.name, shelves: list })
    }
    const general = shelves.filter((s) => !s.categoryId || !catById.has(s.categoryId))
    if (general.length) out.push({ id: 'general', name: 'Rak Umum', shelves: general })
    return out
  }, [group, shelves, state.categories, catById])

  function drop(e: React.DragEvent, shelf: Shelf, level: number, pos: number) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain')
    if (!id) return
    const r = placeProduct(id, shelf.id, level, pos)
    if (!r.ok) toast(r.error, 'error')
  }
  function shift(p: Product, dir: -1 | 1) {
    const sh = state.shelves.find((s) => s.id === p.shelfId)
    if (!sh || p.shelfPos === undefined || p.shelfLevel === undefined) return
    const np = p.shelfPos + dir
    if (np < 0 || np >= SLOTS_PER_LEVEL) {
      // lanjut ke tingkat sebelah
      const nl = p.shelfLevel + dir
      if (nl < 0 || nl >= sh.levels) return toast('Sudah di ujung rak', 'info')
      const r = placeProduct(p.id, sh.id, nl, dir === 1 ? 0 : SLOTS_PER_LEVEL - 1)
      if (!r.ok) toast(r.error, 'error')
      return
    }
    const r = placeProduct(p.id, sh.id, p.shelfLevel, np)
    if (!r.ok) toast(r.error, 'error')
  }

  const editing = state.products.find((p) => p.id === editId) ?? null

  function cabinet(sh: Shelf) {
    const mine = state.products.filter((p) => p.shelfId === sh.id)
    const need = mine.filter((p) => p.stock <= p.minStock).length
    return (
      <section key={sh.id} aria-label={`Rak ${sh.name}`} className="mx-auto max-w-5xl">
        <div className={cn('relative mx-[-6px] flex flex-wrap items-center justify-between gap-2 rounded-t-2xl px-5 py-3 shadow-[0_3px_6px_rgb(90_60_20/0.3)]', WOOD)}>
          <div className="flex min-w-0 items-center gap-2 text-[#4a3412]">
            <Boxes className="size-4 shrink-0" />
            <h3 className="truncate text-sm font-extrabold uppercase tracking-wide">{sh.name}</h3>
            <span className="shrink-0 text-xs font-semibold opacity-70">{mine.length}/{sh.levels * SLOTS_PER_LEVEL} slot</span>
          </div>
          <div className="flex items-center gap-1.5">
            {need > 0 && <Badge tone="low">{need} perlu restok</Badge>}
            {edit && (
              <>
                <IconButton tip="Ubah nama / kategori" className="size-8 bg-white/60" onClick={() => setShelfForm({ open: true, shelf: sh })}><Pencil className="size-4" /></IconButton>
                <IconButton tip="Tambah tingkat" className="size-8 bg-white/60" disabled={sh.levels >= MAX_LEVELS} onClick={() => { const r = updateShelfLevels(sh, sh.levels + 1); if (r) toast(r, 'error') }}><Plus className="size-4" /></IconButton>
                <IconButton tip="Kurangi tingkat" className="size-8 bg-white/60" disabled={sh.levels <= 1} onClick={() => { const r = updateShelfLevels(sh, sh.levels - 1); if (r) toast(r, 'error') }}><Minus className="size-4" /></IconButton>
                <IconButton tip="Hapus rak" className="size-8 bg-white/60 hover:bg-red-soft hover:text-red-600" onClick={() => setDelShelf(sh)}><Trash2 className="size-4" /></IconButton>
              </>
            )}
          </div>
        </div>
        <div className="flex">
          <div className="w-3 shrink-0 bg-gradient-to-r from-[#b48f58] to-[#c9a770] sm:w-4" />
          <div className="min-w-0 flex-1 bg-[#f4e9d0] shadow-[inset_0_6px_10px_rgb(90_60_20/0.18),inset_6px_0_8px_rgb(90_60_20/0.1),inset_-6px_0_8px_rgb(90_60_20/0.1)]" style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 46px, rgba(120,90,40,0.05) 46px 47px)' }}>
            {Array.from({ length: sh.levels }, (_, level) => (
              <div key={level} className="relative">
                {edit && <span className="absolute left-1 top-0.5 z-10 rounded bg-[#b48f58]/80 px-1.5 text-[9px] font-bold text-white">Tingkat {level + 1}</span>}
                <div className="grid grid-cols-2 sm:grid-cols-4">
                  {Array.from({ length: SLOTS_PER_LEVEL }, (_, pos) => {
                    const p = productAt(state, sh.id, level, pos)
                    return (
                      <div key={pos} onDragOver={(e) => edit && e.preventDefault()} onDrop={(e) => edit && drop(e, sh, level, pos)} className="flex min-w-0 flex-col">
                        {p ? (
                          <RackCell product={p} cat={catById.get(p.categoryId) ?? state.categories[0]} dim={filtering && !matches(p)} edit={edit} onOpen={() => setOpenId(p.id)} onMove={() => setMoving(p)} onShift={(d) => shift(p, d)} />
                        ) : (
                          <EmptySlot edit={edit} onClick={() => setPlacing({ shelf: sh, level, pos })} />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="w-3 shrink-0 bg-gradient-to-l from-[#b48f58] to-[#c9a770] sm:w-4" />
        </div>
        <div className={cn('mx-[-6px] h-4 rounded-b-md shadow-soft', WOOD)} />
        <div className="mx-2 flex justify-between sm:mx-6"><span className="h-2 w-6 rounded-b bg-[#8f6d3e]" /><span className="h-2 w-6 rounded-b bg-[#8f6d3e]" /></div>
      </section>
    )
  }

  function updateShelfLevels(sh: Shelf, levels: number): string | null {
    const r = updateShelf(sh.id, { levels })
    return r.ok ? null : r.error
  }

  return (
    <div>
      <PageHeader
        title="Rak Interaktif"
        subtitle="Lihat Rak, Pantau Stok, Kelola Warung. Klik produk untuk detail."
        pose="beres"
        say="Rak rapi, hati tenang. Isi lemari ini selalu sama dengan stok asli."
        actions={
          <>
            <Button variant={edit ? 'primary' : 'secondary'} icon={<LayoutGrid className="size-4" />} onClick={() => setEdit((e) => !e)}>{edit ? 'Selesai Mengatur' : 'Atur Rak'}</Button>
            {edit && <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => setShelfForm({ open: true, shelf: null })}>Rak Baru</Button>}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone="ok">● Aman {counts.ok}</Badge>
        <Badge tone="low">● Menipis {counts.low}</Badge>
        <Badge tone="critical">● Kritis {counts.critical}</Badge>
        <Badge tone="out">● Habis {counts.out}</Badge>
        {edit && <span className="text-xs font-medium text-brand-700">Mode atur: seret produk ke slot lain, atau pakai tombol panah / pindah.</span>}
      </div>

      <div className="mb-5 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Cari nama, SKU, atau barcode…" className="sm:max-w-xs sm:flex-1" />
          <div className="flex flex-wrap gap-2">
            <Chip active={only === 'all'} onClick={() => setOnly('all')}>Semua</Chip>
            <Chip active={only === 'restock'} onClick={() => setOnly('restock')}>Perlu restok</Chip>
            <Chip active={group} onClick={() => setGroup((g) => !g)}>Kelompokkan per kategori</Chip>
          </div>
        </div>
        <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>Semua Rak</Chip>
          {state.categories.map((c) => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>)}
        </div>
      </div>

      {unplaced.length > 0 && (
        <div className="mb-6 rounded-2xl border border-dashed border-amber-300 bg-amber-soft/40 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">Belum ditempatkan ({unplaced.length})</h2>
            <Button size="sm" variant="secondary" icon={<Wand2 className="size-4" />} onClick={() => setConfirmAuto(true)}>Tata Otomatis</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {unplaced.map((p) => (
              <button key={p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} onClick={() => (edit ? setMoving(p) : setOpenId(p.id))} className="flex items-center gap-2 rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-cream-100">
                <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={22} />{p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {state.shelves.length === 0 ? (
        <EmptyState title="Belum ada rak" text="Buat rak pertama atau tata otomatis dari produk yang ada." action={<Button icon={<Plus className="size-4" />} onClick={() => setShelfForm({ open: true, shelf: null })}>Rak Baru</Button>} />
      ) : groups.length === 0 ? (
        <EmptyState title="Rak tidak ditemukan" text="Coba ubah filter kategori." />
      ) : (
        <div className="space-y-10">
          {groups.map((g) => (
            <div key={g.id} className="space-y-8">
              {g.name && <h2 className="flex items-center gap-2 text-base font-extrabold"><span className="h-5 w-1 rounded bg-brand-500" />{g.name}</h2>}
              {g.shelves.map(cabinet)}
            </div>
          ))}
        </div>
      )}

      <ProductDetail productId={openId} onClose={() => setOpenId(null)} onEdit={(id) => setEditId(id)} />
      <ProductForm open={!!editing} product={editing} onClose={() => setEditId(null)} />
      <ShelfForm open={shelfForm.open} shelf={shelfForm.shelf} onClose={() => setShelfForm({ open: false, shelf: null })} />
      <DeleteShelf shelf={delShelf} onClose={() => setDelShelf(null)} />
      <MoveDialog product={moving} onClose={() => setMoving(null)} />
      <PlaceDialog slot={placing} onClose={() => setPlacing(null)} />
      <ConfirmDialog open={confirmAuto} title="Tata otomatis?" message="Produk yang belum punya tempat akan ditaruh di rak sesuai kategorinya (rak atau tingkat baru dibuat bila penuh). Penempatan lain tidak berubah." onConfirm={() => { autoLayout(); toast('Produk ditata otomatis') }} onClose={() => setConfirmAuto(false)} />
    </div>
  )
}
