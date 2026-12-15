import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Plus, Trash2, Wand2 } from 'lucide-react'
import { Button, Field, Modal, NumberInput, cn } from './ui.tsx'
import { ProductArt } from './ProductArt.tsx'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { nextSku, validateProduct } from '../lib/ops.ts'
import type { ProductInput } from '../lib/ops.ts'
import type { Product } from '../lib/types.ts'
import { formatRupiah } from '../lib/format.ts'

export function resizeImage(file: File, max = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('File harus berupa gambar'))
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Ukuran gambar maksimal 8 MB'))
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Gambar tidak valid'))
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * s)
        c.height = Math.round(img.height * s)
        const ctx = c.getContext('2d')!
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, c.width, c.height)
        ctx.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', 0.8))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

interface FormState {
  sku: string
  name: string
  categoryId: string
  image?: string
  cost: number | ''
  price: number | ''
  stock: number | ''
  minStock: number | ''
  unit: string
  active: boolean
  barcode: string
  trackExpiry: boolean
}

export function ProductForm({ open, product, onClose, onSaved }: { open: boolean; product?: Product | null; onClose: () => void; onSaved?: (p: Product) => void }) {
  const store = useStore()
  const toast = useToast()
  const { state } = store
  const [f, setF] = useState<FormState>(() => blank())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [newCat, setNewCat] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  function blank(): FormState {
    return { sku: nextSku(state), name: '', categoryId: state.categories[0]?.id ?? '', cost: '', price: '', stock: 0, minStock: 5, unit: state.settings.units[0] ?? 'pcs', active: true, barcode: '', trackExpiry: false }
  }

  useEffect(() => {
    if (!open) return
    setErrors({})
    setNewCat(null)
    if (product) setF({ ...product, barcode: product.barcode ?? '', trackExpiry: !!product.trackExpiry })
    else setF(blank())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product])

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((x) => ({ ...x, [k]: v }))
  const toInput = (): ProductInput => ({
    ...f,
    cost: f.cost === '' ? NaN : f.cost,
    price: f.price === '' ? NaN : f.price,
    stock: f.stock === '' ? NaN : f.stock,
    minStock: f.minStock === '' ? NaN : f.minStock,
  })

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      set('image', await resizeImage(file))
    } catch (err) {
      toast((err as Error).message, 'error')
    }
  }

  function addCategory() {
    const r = store.addCategory(newCat ?? '')
    if (!r.ok) return toast(r.error, 'error')
    set('categoryId', r.data.id)
    setNewCat(null)
    toast(`Kategori "${r.data.name}" ditambahkan`)
  }

  function submit() {
    const input = toInput()
    const errs = validateProduct(state, input, product?.id)
    setErrors(errs)
    if (Object.keys(errs).length) return toast('Periksa kembali isian yang ditandai', 'error')
    const r = product ? store.updateProduct(product.id, input) : store.addProduct(input)
    if (!r.ok) return toast(r.error, 'error')
    toast(product ? `"${r.data.name}" diperbarui` : `"${r.data.name}" ditambahkan ke katalog & rak`)
    onSaved?.(r.data)
    onClose()
  }

  const kind = state.categories.find((c) => c.id === f.categoryId)?.kind ?? 'box'
  const margin = f.price !== '' && f.cost !== '' && f.price > 0 ? Math.round(((f.price - f.cost) / f.price) * 100) : null

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={product ? 'Edit Produk' : 'Tambah Produk Baru'}
      footer={<><Button variant="secondary" onClick={onClose}>Batal</Button><Button onClick={submit}>{product ? 'Simpan Perubahan' : 'Simpan Produk'}</Button></>}
    >
      <div className="grid gap-4 sm:grid-cols-[9rem_1fr]">
        <div className="flex flex-col items-center gap-2">
          <div className="grid size-32 place-items-center rounded-2xl border border-dashed border-line bg-cream-50">
            <ProductArt name={f.name || 'Produk'} kind={kind} image={f.image} size={96} />
          </div>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={onFile} />
          <Button size="sm" variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => file.current?.click()}>Unggah Foto</Button>
          {f.image && <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => set('image', undefined)}>Pakai ilustrasi</Button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama Produk *" error={errors.name} className="sm:col-span-2">
            <input className={cn('input', errors.name && 'invalid')} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="cth. Indomie Goreng" autoFocus />
          </Field>
          <Field label="SKU *" error={errors.sku}>
            <div className="flex gap-1.5">
              <input className={cn('input', errors.sku && 'invalid')} value={f.sku} onChange={(e) => set('sku', e.target.value)} />
              <button type="button" onClick={() => set('sku', nextSku(state))} data-tip="Buat SKU otomatis" aria-label="Buat SKU otomatis" className="grid shrink-0 place-items-center rounded-xl border border-line px-2.5 text-ink-soft hover:bg-cream-100"><Wand2 className="size-4" /></button>
            </div>
          </Field>
          <Field label="Kategori *" error={errors.categoryId}>
            {newCat === null ? (
              <div className="flex gap-1.5">
                <select className={cn('input', errors.categoryId && 'invalid')} value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
                  {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button type="button" onClick={() => setNewCat('')} data-tip="Kategori baru" aria-label="Kategori baru" className="grid shrink-0 place-items-center rounded-xl border border-line px-2.5 text-ink-soft hover:bg-cream-100"><Plus className="size-4" /></button>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input className="input" autoFocus placeholder="Nama kategori baru" value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory() } }} />
                <Button type="button" size="sm" onClick={addCategory}>Tambah</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setNewCat(null)}>Batal</Button>
              </div>
            )}
          </Field>
          <Field label="Harga Modal (Rp) *" error={errors.cost}>
            <NumberInput prefix="Rp" value={f.cost} onChange={(v) => set('cost', v)} invalid={!!errors.cost} placeholder="0" />
          </Field>
          <Field label="Harga Jual (Rp) *" error={errors.price} hint={margin !== null ? `Margin ${margin}% · laba ${formatRupiah((f.price as number) - (f.cost as number))}/unit` : undefined}>
            <NumberInput prefix="Rp" value={f.price} onChange={(v) => set('price', v)} invalid={!!errors.price} placeholder="0" />
          </Field>
          <Field label={product ? 'Stok Saat Ini' : 'Stok Awal'} error={errors.stock} hint={product ? 'Mengubah stok di sini dicatat sebagai penyesuaian stok.' : undefined}>
            <NumberInput value={f.stock} onChange={(v) => set('stock', v)} invalid={!!errors.stock} />
          </Field>
          <Field label="Minimum Stok *" error={errors.minStock} hint="Di bawah/sama dengan angka ini produk masuk daftar restok.">
            <NumberInput value={f.minStock} onChange={(v) => set('minStock', v)} invalid={!!errors.minStock} />
          </Field>
          <Field label="Satuan *" error={errors.unit}>
            <input className={cn('input', errors.unit && 'invalid')} list="unit-list" value={f.unit} onChange={(e) => set('unit', e.target.value)} />
            <datalist id="unit-list">{state.settings.units.map((u) => <option key={u} value={u} />)}</datalist>
          </Field>
          <Field label="Barcode (opsional)" error={errors.barcode} hint="Ketik atau pindai di kasir untuk mencari produk.">
            <input className={cn('input', errors.barcode && 'invalid')} inputMode="numeric" value={f.barcode} onChange={(e) => set('barcode', e.target.value)} placeholder="cth. 8996001600146" />
          </Field>
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-line px-3.5 py-2.5">
            <input type="checkbox" className="size-4 accent-brand-600" checked={f.trackExpiry} onChange={(e) => set('trackExpiry', e.target.checked)} />
            <span className="text-sm"><b className="font-semibold">Lacak kedaluwarsa</b><span className="block text-xs text-ink-mute">Isi tanggal exp. per batch saat pembelian</span></span>
          </label>
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-line px-3.5 py-2.5">
            <input type="checkbox" className="size-4 accent-brand-600" checked={f.active} onChange={(e) => set('active', e.target.checked)} />
            <span className="text-sm"><b className="font-semibold">Produk aktif</b><span className="block text-xs text-ink-mute">Nonaktif = tidak muncul di kasir</span></span>
          </label>
        </div>
      </div>
    </Modal>
  )
}
