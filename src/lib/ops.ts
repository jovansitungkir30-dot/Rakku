import type {
  AppState,
  Batch,
  Category,
  CategoryKind,
  MovementType,
  PaymentMethod,
  Product,
  Purchase,
  PurchaseItem,
  Result,
  Sale,
  SaleItem,
  Shelf,
  StockMovement,
} from './types.ts'
import { calcChange, calcDiscount, calcSubtotal, calcTotal, weightedAvgCost } from './calc.ts'
import type { Discount } from './calc.ts'
import { formatRupiah } from './format.ts'

/**
 * Seluruh logika bisnis (pure function). Setiap fungsi menerima state lama
 * dan mengembalikan state baru, sehingga satu operasi selalu atomik:
 * stok, StockMovement, batch, dan transaksi berubah bersamaan atau tidak sama sekali.
 */

let counter = 0
export const uid = (): string =>
  `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 7)}`

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })
const ymd = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

export const SLOTS_PER_LEVEL = 4
export const MAX_LEVELS = 8

export function nextNumber(prefix: string, existing: string[], date: Date): string {
  const base = `${prefix}-${ymd(date)}-`
  let max = 0
  for (const n of existing) {
    if (n.startsWith(base)) max = Math.max(max, parseInt(n.slice(base.length), 10) || 0)
  }
  return `${base}${String(max + 1).padStart(3, '0')}`
}

function movement(
  p: { id: string; name: string },
  type: MovementType,
  before: number,
  after: number,
  at: Date,
  ref?: string,
  note?: string,
): StockMovement {
  return {
    id: uid(),
    productId: p.id,
    productName: p.name,
    type,
    change: after - before,
    before,
    after,
    createdAt: at.toISOString(),
    ref,
    note,
  }
}

/** Tambahkan catatan riwayat aktivitas (maksimal 400 terbaru). */
export function withLog(state: AppState, kind: string, message: string, at = new Date(), ref?: string): AppState {
  const activity = [...state.activity, { id: uid(), at: at.toISOString(), kind, message, ref }]
  return { ...state, activity: activity.length > 400 ? activity.slice(-400) : activity }
}

/* ---------------------------------------------------------------- batch */

/** Kurangi batch produk dengan prinsip FEFO (kedaluwarsa terdekat keluar lebih dulu). */
export function deductFefo(batches: Batch[], productId: string, qty: number): Batch[] {
  let left = qty
  const take = new Map<string, number>()
  const active = batches
    .filter((b) => b.productId === productId && b.qty > 0 && !b.disposedAt)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  for (const b of active) {
    if (left <= 0) break
    const t = Math.min(b.qty, left)
    take.set(b.id, t)
    left -= t
  }
  if (take.size === 0) return batches
  return batches.map((b) => (take.has(b.id) ? { ...b, qty: b.qty - take.get(b.id)! } : b))
}

/** Pastikan total batch aktif tidak pernah melebihi stok produk. */
function clampBatches(batches: Batch[], product: Product): Batch[] {
  const sum = batches.filter((b) => b.productId === product.id && !b.disposedAt).reduce((s, b) => s + b.qty, 0)
  return sum > product.stock ? deductFefo(batches, product.id, sum - product.stock) : batches
}

export type ExpiryStatus = 'expired' | 'near' | 'ok'
export function expiryStatus(expiryDate: string, today: Date, warnDays: number): ExpiryStatus {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const e = new Date(`${expiryDate}T00:00:00`).getTime()
  const days = Math.round((e - t) / 86400000)
  if (days < 0) return 'expired'
  return days <= warnDays ? 'near' : 'ok'
}
export function daysUntil(expiryDate: string, today = new Date()): number {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  return Math.round((new Date(`${expiryDate}T00:00:00`).getTime() - t) / 86400000)
}

/* ---------------------------------------------------------------- rak */

export const slotKey = (shelfId: string, level: number, pos: number) => `${shelfId}:${level}:${pos}`

export function productAt(state: AppState, shelfId: string, level: number, pos: number): Product | undefined {
  return state.products.find((p) => p.shelfId === shelfId && p.shelfLevel === level && p.shelfPos === pos)
}

function freeSlot(state: AppState, shelfId: string): { level: number; pos: number } | null {
  const shelf = state.shelves.find((s) => s.id === shelfId)
  if (!shelf) return null
  const used = new Set(state.products.filter((p) => p.shelfId === shelfId).map((p) => `${p.shelfLevel}:${p.shelfPos}`))
  for (let l = 0; l < shelf.levels; l++) for (let x = 0; x < SLOTS_PER_LEVEL; x++) if (!used.has(`${l}:${x}`)) return { level: l, pos: x }
  return null
}

function validShelfName(state: AppState, name: string, selfId?: string): string | null {
  const n = name.trim()
  if (!n) return 'Nama rak wajib diisi'
  if (n.length > 40) return 'Nama rak maksimal 40 karakter'
  if (state.shelves.some((s) => s.id !== selfId && s.name.toLowerCase() === n.toLowerCase())) return 'Nama rak sudah dipakai'
  return null
}

export function addShelf(state: AppState, name: string, categoryId: string | null, levels: number, now = new Date()): Result<Shelf> {
  const err = validShelfName(state, name)
  if (err) return fail(err)
  if (!Number.isInteger(levels) || levels < 1 || levels > MAX_LEVELS) return fail(`Jumlah tingkat 1–${MAX_LEVELS}`)
  if (categoryId && !state.categories.some((c) => c.id === categoryId)) return fail('Kategori tidak ditemukan')
  const shelf: Shelf = { id: uid(), name: name.trim(), categoryId, levels, createdAt: now.toISOString() }
  return { ok: true, state: withLog({ ...state, shelves: [...state.shelves, shelf] }, 'shelf', `Rak "${shelf.name}" dibuat`, now), data: shelf }
}

export function updateShelf(state: AppState, id: string, patch: { name?: string; categoryId?: string | null; levels?: number }, now = new Date()): Result<Shelf> {
  const sh = state.shelves.find((s) => s.id === id)
  if (!sh) return fail('Rak tidak ditemukan')
  const next = { ...sh }
  if (patch.name !== undefined) {
    const err = validShelfName(state, patch.name, id)
    if (err) return fail(err)
    next.name = patch.name.trim()
  }
  if (patch.categoryId !== undefined) {
    if (patch.categoryId && !state.categories.some((c) => c.id === patch.categoryId)) return fail('Kategori tidak ditemukan')
    next.categoryId = patch.categoryId
  }
  if (patch.levels !== undefined) {
    if (!Number.isInteger(patch.levels) || patch.levels < 1 || patch.levels > MAX_LEVELS) return fail(`Jumlah tingkat 1–${MAX_LEVELS}`)
    const blocked = state.products.filter((p) => p.shelfId === id && (p.shelfLevel ?? 0) >= patch.levels!)
    if (blocked.length) return fail(`Pindahkan ${blocked.length} produk dari tingkat yang akan dihapus terlebih dahulu`)
    next.levels = patch.levels
  }
  return { ok: true, state: withLog({ ...state, shelves: state.shelves.map((s) => (s.id === id ? next : s)) }, 'shelf', `Rak "${next.name}" diperbarui`, now), data: next }
}

/** moveTo: id rak tujuan, null = lepas ke "belum ditempatkan", undefined = wajib jika rak berisi produk. */
export function deleteShelf(state: AppState, id: string, moveTo?: string | null, now = new Date()): Result {
  const sh = state.shelves.find((s) => s.id === id)
  if (!sh) return fail('Rak tidak ditemukan')
  const inside = state.products.filter((p) => p.shelfId === id)
  let s2: AppState = state
  if (inside.length) {
    if (moveTo === undefined) return fail(`Rak masih berisi ${inside.length} produk. Pilih tujuan pemindahan.`)
    if (moveTo === id) return fail('Tujuan pemindahan tidak valid')
    if (moveTo !== null) {
      if (!state.shelves.some((s) => s.id === moveTo)) return fail('Rak tujuan tidak ditemukan')
      for (const p of inside) {
        const slot = freeSlot(s2, moveTo)
        if (!slot) return fail('Slot di rak tujuan tidak cukup')
        s2 = { ...s2, products: s2.products.map((x) => (x.id === p.id ? { ...x, shelfId: moveTo, shelfLevel: slot.level, shelfPos: slot.pos } : x)) }
      }
    } else {
      s2 = { ...s2, products: s2.products.map((x) => (x.shelfId === id ? { ...x, shelfId: null, shelfLevel: undefined, shelfPos: undefined } : x)) }
    }
  }
  s2 = { ...s2, shelves: s2.shelves.filter((s) => s.id !== id) }
  return { ok: true, state: withLog(s2, 'shelf', `Rak "${sh.name}" dihapus`, now), data: undefined }
}

/** Tempatkan produk pada slot tertentu. Jika slot terisi, produk saling bertukar tempat. */
export function placeProduct(state: AppState, productId: string, shelfId: string | null, level = 0, pos = 0): Result {
  const p = state.products.find((x) => x.id === productId)
  if (!p) return fail('Produk tidak ditemukan')
  if (shelfId === null) {
    return { ok: true, state: { ...state, products: state.products.map((x) => (x.id === productId ? { ...x, shelfId: null, shelfLevel: undefined, shelfPos: undefined } : x)) }, data: undefined }
  }
  const sh = state.shelves.find((s) => s.id === shelfId)
  if (!sh) return fail('Rak tidak ditemukan')
  if (!Number.isInteger(level) || level < 0 || level >= sh.levels) return fail('Tingkat rak tidak valid')
  if (!Number.isInteger(pos) || pos < 0 || pos >= SLOTS_PER_LEVEL) return fail('Posisi tidak valid')
  const occupant = productAt(state, shelfId, level, pos)
  if (occupant?.id === productId) return { ok: true, state, data: undefined }
  const old = { shelfId: p.shelfId ?? null, shelfLevel: p.shelfLevel, shelfPos: p.shelfPos }
  const products = state.products.map((x) => {
    if (x.id === productId) return { ...x, shelfId, shelfLevel: level, shelfPos: pos }
    if (occupant && x.id === occupant.id) return { ...x, ...old }
    return x
  })
  const next = withLog({ ...state, products }, 'shelf', `"${p.name}" dipindah ke rak "${sh.name}" tingkat ${level + 1}`)
  return { ok: true, state: next, data: undefined }
}

/** Tempatkan produk di rak kategorinya (membuat rak/tingkat bila perlu). */
function autoPlaceOne(state: AppState, productId: string): AppState {
  const p = state.products.find((x) => x.id === productId)
  if (!p) return state
  let s = state
  let shelves = s.shelves.filter((sh) => sh.categoryId === p.categoryId)
  for (const sh of shelves) {
    const slot = freeSlot(s, sh.id)
    if (slot) return { ...s, products: s.products.map((x) => (x.id === productId ? { ...x, shelfId: sh.id, shelfLevel: slot.level, shelfPos: slot.pos } : x)) }
  }
  if (shelves.length) {
    const last = shelves[shelves.length - 1]
    if (last.levels < MAX_LEVELS) {
      s = { ...s, shelves: s.shelves.map((x) => (x.id === last.id ? { ...x, levels: x.levels + 1 } : x)) }
      return { ...s, products: s.products.map((x) => (x.id === productId ? { ...x, shelfId: last.id, shelfLevel: last.levels, shelfPos: 0 } : x)) }
    }
  }
  const cat = s.categories.find((c) => c.id === p.categoryId)
  let name = `Rak ${cat?.name ?? 'Baru'}`
  let n = 2
  while (s.shelves.some((x) => x.name.toLowerCase() === name.toLowerCase())) name = `Rak ${cat?.name ?? 'Baru'} ${n++}`
  const shelf: Shelf = { id: uid(), name, categoryId: p.categoryId, levels: 1, createdAt: new Date().toISOString() }
  shelves = [shelf]
  s = { ...s, shelves: [...s.shelves, shelf] }
  return { ...s, products: s.products.map((x) => (x.id === productId ? { ...x, shelfId: shelf.id, shelfLevel: 0, shelfPos: 0 } : x)) }
}

/** Tata otomatis semua produk yang belum punya tempat. */
export function autoLayout(state: AppState): AppState {
  let s = state
  for (const p of state.products) {
    const cur = s.products.find((x) => x.id === p.id)!
    const valid = cur.shelfId && s.shelves.some((sh) => sh.id === cur.shelfId) && cur.shelfLevel !== undefined && cur.shelfPos !== undefined
    if (!valid) s = autoPlaceOne(s, p.id)
  }
  return s
}

/* ---------------------------------------------------------------- produk */

export interface ProductInput {
  sku: string
  name: string
  categoryId: string
  image?: string
  cost: number
  price: number
  stock: number
  minStock: number
  unit: string
  active: boolean
  barcode?: string
  trackExpiry?: boolean
}

export function validateProduct(state: AppState, input: ProductInput, selfId?: string): Record<string, string> {
  const e: Record<string, string> = {}
  if (!input.name.trim()) e.name = 'Nama produk wajib diisi'
  const sku = input.sku.trim()
  if (!sku) e.sku = 'SKU wajib diisi'
  else if (state.products.some((p) => p.id !== selfId && p.sku.toLowerCase() === sku.toLowerCase())) e.sku = 'SKU sudah digunakan produk lain'
  const bc = (input.barcode ?? '').trim()
  if (bc) {
    if (!/^[0-9A-Za-z\-]{4,32}$/.test(bc)) e.barcode = 'Barcode 4–32 karakter (huruf/angka)'
    else if (state.products.some((p) => p.id !== selfId && (p.barcode ?? '').toLowerCase() === bc.toLowerCase())) e.barcode = 'Barcode sudah dipakai produk lain'
  }
  if (!input.categoryId || !state.categories.some((c) => c.id === input.categoryId)) e.categoryId = 'Pilih kategori'
  if (!Number.isFinite(input.cost) || input.cost < 0) e.cost = 'Harga modal harus angka positif'
  if (!Number.isFinite(input.price) || input.price <= 0) e.price = 'Harga jual harus lebih dari 0'
  if (!Number.isInteger(input.stock) || input.stock < 0) e.stock = 'Stok tidak boleh negatif'
  if (!Number.isInteger(input.minStock) || input.minStock < 0) e.minStock = 'Minimum stok tidak boleh negatif'
  if (!input.unit.trim()) e.unit = 'Satuan wajib diisi'
  return e
}

export function nextSku(state: AppState): string {
  let max = 0
  for (const p of state.products) {
    const m = /^RK-(\d+)$/i.exec(p.sku)
    if (m) max = Math.max(max, parseInt(m[1], 10))
  }
  return `RK-${String(max + 1).padStart(3, '0')}`
}

export function addProduct(state: AppState, input: ProductInput, now = new Date()): Result<Product> {
  const errs = validateProduct(state, input)
  const first = Object.values(errs)[0]
  if (first) return fail(first)
  const product: Product = {
    id: uid(),
    sku: input.sku.trim(),
    name: input.name.trim(),
    categoryId: input.categoryId,
    image: input.image,
    cost: Math.round(input.cost),
    price: Math.round(input.price),
    stock: input.stock,
    minStock: input.minStock,
    unit: input.unit.trim(),
    active: input.active,
    createdAt: now.toISOString(),
    barcode: input.barcode?.trim() || undefined,
    trackExpiry: !!input.trackExpiry,
    shelfId: null,
  }
  const movements =
    product.stock > 0
      ? [...state.movements, movement(product, 'initial', 0, product.stock, now, undefined, 'Stok awal produk')]
      : state.movements
  let s: AppState = { ...state, products: [...state.products, product], movements }
  s = autoPlaceOne(s, product.id)
  s = withLog(s, 'product', `Produk "${product.name}" ditambahkan`, now)
  return { ok: true, state: s, data: s.products.find((p) => p.id === product.id)! }
}

export function updateProduct(state: AppState, id: string, input: ProductInput, now = new Date()): Result<Product> {
  const old = state.products.find((p) => p.id === id)
  if (!old) return fail('Produk tidak ditemukan')
  const errs = validateProduct(state, input, id)
  const first = Object.values(errs)[0]
  if (first) return fail(first)
  const product: Product = {
    ...old,
    sku: input.sku.trim(),
    name: input.name.trim(),
    categoryId: input.categoryId,
    image: input.image,
    cost: Math.round(input.cost),
    price: Math.round(input.price),
    stock: input.stock,
    minStock: input.minStock,
    unit: input.unit.trim(),
    active: input.active,
    barcode: input.barcode?.trim() || undefined,
    trackExpiry: !!input.trackExpiry,
  }
  let batches = state.batches
  let movements = state.movements
  if (product.stock !== old.stock) {
    movements = [...movements, movement(product, 'adjustment', old.stock, product.stock, now, undefined, 'Koreksi stok dari edit produk')]
    if (product.stock < old.stock) batches = deductFefo(batches, id, old.stock - product.stock)
  }
  const s = withLog({ ...state, products: state.products.map((p) => (p.id === id ? product : p)), movements, batches }, 'product', `Produk "${product.name}" diperbarui`, now)
  return { ok: true, state: s, data: product }
}

export function deleteProduct(state: AppState, id: string, now = new Date()): Result {
  const p = state.products.find((x) => x.id === id)
  if (!p) return fail('Produk tidak ditemukan')
  const s = withLog({ ...state, products: state.products.filter((x) => x.id !== id), batches: state.batches.filter((b) => b.productId !== id || b.disposedAt) }, 'product', `Produk "${p.name}" dihapus`, now)
  return { ok: true, state: s, data: undefined }
}

export function adjustStock(state: AppState, id: string, newStock: number, note: string, now = new Date(), ref?: string): Result<Product> {
  const p = state.products.find((x) => x.id === id)
  if (!p) return fail('Produk tidak ditemukan')
  if (!Number.isInteger(newStock) || newStock < 0) return fail('Stok tidak boleh negatif')
  if (newStock === p.stock) return fail('Jumlah stok tidak berubah')
  const np = { ...p, stock: newStock }
  const batches = newStock < p.stock ? deductFefo(state.batches, id, p.stock - newStock) : state.batches
  const s = withLog(
    {
      ...state,
      products: state.products.map((x) => (x.id === id ? np : x)),
      batches,
      movements: [...state.movements, movement(np, 'adjustment', p.stock, newStock, now, ref, note.trim() || 'Penyesuaian stok manual')],
    },
    'stock',
    `Stok "${p.name}" disesuaikan ${p.stock} → ${newStock}`,
    now,
    ref,
  )
  return { ok: true, state: s, data: np }
}

export interface OpnameEntry {
  productId: string
  physical: number
  reason: string
}

/** Terapkan hasil stok opname secara atomik. Hanya baris yang berselisih yang diubah. */
export function applyOpname(state: AppState, entries: OpnameEntry[], now = new Date()): Result<{ ref: string; changed: number }> {
  const changed = entries.filter((e) => {
    const p = state.products.find((x) => x.id === e.productId)
    return p && e.physical !== p.stock
  })
  for (const e of entries) {
    const p = state.products.find((x) => x.id === e.productId)
    if (!p) return fail('Ada produk yang sudah tidak tersedia')
    if (!Number.isInteger(e.physical) || e.physical < 0) return fail(`Stok fisik ${p.name} tidak valid`)
  }
  if (changed.length === 0) return fail('Tidak ada selisih stok untuk disimpan')
  for (const e of changed) if (!e.reason.trim()) {
    return fail(`Alasan penyesuaian ${state.products.find((x) => x.id === e.productId)!.name} wajib diisi`)
  }
  const ref = nextNumber('OPN', state.movements.map((m) => m.ref ?? ''), now)
  let s = state
  for (const e of changed) {
    const r = adjustStock(s, e.productId, e.physical, `Opname: ${e.reason.trim()}`, now, ref)
    if (!r.ok) return r
    s = r.state
  }
  return { ok: true, state: withLog(s, 'opname', `Stok opname ${ref}: ${changed.length} produk disesuaikan`, now, ref), data: { ref, changed: changed.length } }
}

export function disposeBatch(state: AppState, batchId: string, reason: string, now = new Date()): Result {
  const b = state.batches.find((x) => x.id === batchId)
  if (!b) return fail('Batch tidak ditemukan')
  if (b.disposedAt) return fail('Batch sudah dikeluarkan')
  const p = state.products.find((x) => x.id === b.productId)
  if (!p) return fail('Produk batch sudah dihapus')
  if (b.qty <= 0) return fail('Batch sudah habis terjual')
  const qty = Math.min(b.qty, p.stock)
  const np = { ...p, stock: p.stock - qty }
  const s = withLog(
    {
      ...state,
      products: state.products.map((x) => (x.id === p.id ? np : x)),
      batches: state.batches.map((x) => (x.id === batchId ? { ...x, qty: 0, disposedAt: now.toISOString(), disposedQty: qty, disposeReason: reason.trim() || 'Kedaluwarsa' } : x)),
      movements: [...state.movements, movement(np, 'disposal', p.stock, np.stock, now, undefined, `Dikeluarkan (${reason.trim() || 'Kedaluwarsa'}), exp ${b.expiryDate}`)],
    },
    'stock',
    `${qty} ${p.unit} "${p.name}" dikeluarkan dari stok (${reason.trim() || 'kedaluwarsa'})`,
    now,
  )
  return { ok: true, state: s, data: undefined }
}

export function addCategory(state: AppState, name: string, kind: CategoryKind = 'box'): Result<Category> {
  const n = name.trim()
  if (!n) return fail('Nama kategori wajib diisi')
  if (state.categories.some((c) => c.name.toLowerCase() === n.toLowerCase())) return fail('Kategori sudah ada')
  const cat: Category = { id: uid(), name: n, kind, hue: (state.categories.length * 47 + 20) % 360 }
  return { ok: true, state: { ...state, categories: [...state.categories, cat] }, data: cat }
}

/* ---------------------------------------------------------------- penjualan */

export interface CheckoutInput {
  items: { productId: string; qty: number }[]
  discount?: Discount | null
  payment: PaymentMethod
  cashReceived?: number
  now?: Date
  demo?: boolean
}

export function checkout(state: AppState, input: CheckoutInput): Result<Sale> {
  const now = input.now ?? new Date()
  if (input.items.length === 0) return fail('Keranjang masih kosong')

  const qtyById = new Map<string, number>()
  for (const i of input.items) {
    if (!Number.isInteger(i.qty) || i.qty < 1) return fail('Jumlah barang tidak valid')
    qtyById.set(i.productId, (qtyById.get(i.productId) ?? 0) + i.qty)
  }

  const saleItems: SaleItem[] = []
  for (const [productId, qty] of qtyById) {
    const p = state.products.find((x) => x.id === productId)
    if (!p) return fail('Ada produk yang sudah tidak tersedia')
    if (!p.active) return fail(`${p.name} sedang nonaktif`)
    if (qty > p.stock) return fail(`Stok ${p.name} tidak cukup (tersisa ${p.stock} ${p.unit})`)
    saleItems.push({ productId, name: p.name, sku: p.sku, unit: p.unit, qty, price: p.price, cost: p.cost })
  }

  const subtotal = calcSubtotal(saleItems)
  const discount = calcDiscount(subtotal, input.discount)
  const total = calcTotal(subtotal, discount)

  let cashReceived: number | undefined
  let change: number | undefined
  if (input.payment === 'Tunai') {
    cashReceived = input.cashReceived ?? 0
    if (!Number.isFinite(cashReceived) || cashReceived < total) return fail('Uang diterima kurang dari total')
    change = calcChange(total, cashReceived)
  }

  const number = nextNumber('TRX', state.sales.map((s) => s.number), now)
  const sale: Sale = {
    id: uid(),
    number,
    createdAt: now.toISOString(),
    items: saleItems,
    subtotal,
    discount,
    total,
    payment: input.payment,
    cashReceived,
    change,
    status: 'completed',
    demo: input.demo,
  }

  const moves: StockMovement[] = []
  let batches = state.batches
  const products = state.products.map((p) => {
    const qty = qtyById.get(p.id)
    if (!qty) return p
    const np = { ...p, stock: p.stock - qty }
    moves.push(movement(np, 'sale', p.stock, np.stock, now, number))
    batches = deductFefo(batches, p.id, qty)
    return np
  })

  const s = withLog(
    { ...state, products, batches, sales: [...state.sales, sale], movements: [...state.movements, ...moves] },
    'sale',
    `Penjualan ${number} · ${formatRupiah(total)} (${sale.payment})`,
    now,
    number,
  )
  return { ok: true, state: s, data: sale }
}

export function voidSale(state: AppState, saleId: string, reason = '', now = new Date()): Result<Sale> {
  const sale = state.sales.find((s) => s.id === saleId)
  if (!sale) return fail('Transaksi tidak ditemukan')
  if (sale.status === 'void') return fail('Transaksi sudah dibatalkan')
  const moves: StockMovement[] = []
  const products = state.products.map((p) => {
    const it = sale.items.find((i) => i.productId === p.id)
    if (!it) return p
    const np = { ...p, stock: p.stock + it.qty }
    moves.push(movement(np, 'void_sale', p.stock, np.stock, now, sale.number, 'Pembatalan transaksi'))
    return np
  })
  const voided: Sale = { ...sale, status: 'void', voidedAt: now.toISOString(), voidReason: reason.trim() || undefined }
  const s = withLog(
    { ...state, products, sales: state.sales.map((x) => (x.id === saleId ? voided : x)), movements: [...state.movements, ...moves] },
    'void',
    `Transaksi ${sale.number} dibatalkan`,
    now,
    sale.number,
  )
  return { ok: true, state: s, data: voided }
}

/* ---------------------------------------------------------------- pembelian */

export interface PurchaseInput {
  supplierName: string
  date: Date
  note?: string
  items: { productId: string; qty: number; unitCost: number; expiryDate?: string }[]
  updateCost: boolean
  demo?: boolean
}

export function createPurchase(state: AppState, input: PurchaseInput): Result<Purchase> {
  const supplierName = input.supplierName.trim()
  if (!supplierName) return fail('Nama supplier wajib diisi')
  if (input.items.length === 0) return fail('Tambahkan minimal satu produk')

  const working = new Map(state.products.map((p) => [p.id, { ...p }]))
  const items: PurchaseItem[] = []
  const moves: StockMovement[] = []
  const newBatches: Batch[] = []
  const at = input.date
  const number = nextNumber('PB', state.purchases.map((p) => p.number), at)

  for (const it of input.items) {
    const p = working.get(it.productId)
    if (!p) return fail('Ada produk yang sudah tidak tersedia')
    if (!Number.isInteger(it.qty) || it.qty < 1) return fail(`Jumlah ${p.name} harus bilangan bulat positif`)
    if (!Number.isFinite(it.unitCost) || it.unitCost <= 0) return fail(`Harga beli ${p.name} harus lebih dari 0`)
    if (it.expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(it.expiryDate)) return fail(`Tanggal kedaluwarsa ${p.name} tidak valid`)
    if (p.trackExpiry && !it.expiryDate) return fail(`Isi tanggal kedaluwarsa untuk ${p.name}`)
    const before = p.stock
    p.stock += it.qty
    if (input.updateCost) p.cost = weightedAvgCost(before, p.cost, it.qty, it.unitCost)
    moves.push(movement(p, 'in', before, p.stock, at, number, `Pembelian dari ${supplierName}`))
    items.push({ productId: p.id, name: p.name, sku: p.sku, unit: p.unit, qty: it.qty, unitCost: Math.round(it.unitCost), expiryDate: it.expiryDate || undefined })
    if (it.expiryDate) {
      newBatches.push({ id: uid(), productId: p.id, productName: p.name, qty: it.qty, initialQty: it.qty, expiryDate: it.expiryDate, receivedAt: at.toISOString(), ref: number })
    }
  }

  let suppliers = state.suppliers
  let supplier = suppliers.find((s) => s.name.toLowerCase() === supplierName.toLowerCase())
  if (!supplier) {
    supplier = { id: uid(), name: supplierName }
    suppliers = [...suppliers, supplier]
  }

  const purchase: Purchase = {
    id: uid(),
    number,
    supplierId: supplier.id,
    supplierName: supplier.name,
    date: at.toISOString(),
    items,
    total: items.reduce((s, i) => s + i.qty * i.unitCost, 0),
    note: input.note?.trim() || undefined,
    status: 'completed',
    demo: input.demo,
  }

  const s = withLog(
    {
      ...state,
      suppliers,
      products: state.products.map((p) => working.get(p.id) ?? p),
      purchases: [...state.purchases, purchase],
      movements: [...state.movements, ...moves],
      batches: [...state.batches, ...newBatches],
    },
    'purchase',
    `Pembelian ${number} dari ${supplier.name} · ${formatRupiah(purchase.total)}`,
    at,
    number,
  )
  return { ok: true, state: s, data: purchase }
}

export function voidPurchase(state: AppState, purchaseId: string, now = new Date()): Result<Purchase> {
  const pu = state.purchases.find((p) => p.id === purchaseId)
  if (!pu) return fail('Pembelian tidak ditemukan')
  if (pu.status === 'void') return fail('Pembelian sudah dibatalkan')
  for (const it of pu.items) {
    const p = state.products.find((x) => x.id === it.productId)
    if (!p) return fail(`${it.name} sudah dihapus dari katalog, pembelian tidak bisa dibatalkan`)
    if (p.stock < it.qty) return fail(`Stok ${p.name} (${p.stock}) lebih kecil dari jumlah pembelian (${it.qty}); sebagian sudah terjual`)
  }
  const moves: StockMovement[] = []
  const products = state.products.map((p) => {
    const it = pu.items.find((i) => i.productId === p.id)
    if (!it) return p
    const np = { ...p, stock: p.stock - it.qty }
    moves.push(movement(np, 'void_purchase', p.stock, np.stock, now, pu.number, 'Pembatalan pembelian'))
    return np
  })
  let batches = state.batches.filter((b) => !(b.ref === pu.number && !b.disposedAt))
  for (const p of products) batches = clampBatches(batches, p)
  const voided: Purchase = { ...pu, status: 'void', voidedAt: now.toISOString() }
  const s = withLog(
    { ...state, products, batches, purchases: state.purchases.map((p) => (p.id === purchaseId ? voided : p)), movements: [...state.movements, ...moves] },
    'void',
    `Pembelian ${pu.number} dibatalkan`,
    now,
    pu.number,
  )
  return { ok: true, state: s, data: voided }
}
