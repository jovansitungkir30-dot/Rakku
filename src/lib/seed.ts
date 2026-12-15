import type { AppState, Category, PaymentMethod, Product } from './types.ts'
import { addProduct, autoLayout, checkout, createPurchase, uid, withLog } from './ops.ts'
import type { ProductInput } from './ops.ts'
import { calcDiscount, calcSubtotal, calcTotal } from './calc.ts'
import { addDays, toDateInput } from './format.ts'

export const STATE_VERSION = 2

export const DEFAULT_UNITS = ['pcs', 'bungkus', 'botol', 'sachet', 'pak', 'kg', 'liter', 'karung', 'pouch', 'kotak', 'box', 'tube']

const CATEGORIES: Category[] = [
  { id: 'cat-snack', name: 'Makanan Ringan', kind: 'snack', hue: 28 },
  { id: 'cat-drink', name: 'Minuman', kind: 'drink', hue: 205 },
  { id: 'cat-staple', name: 'Sembako', kind: 'staple', hue: 42 },
  { id: 'cat-body', name: 'Perawatan Tubuh', kind: 'body', hue: 330 },
  { id: 'cat-home', name: 'Kebutuhan Rumah Tangga', kind: 'home', hue: 170 },
]

export function createEmptyState(): AppState {
  return {
    version: STATE_VERSION,
    settings: {
      name: 'Warung Saya',
      tagline: 'Lihat Rak, Pantau Stok, Kelola Warung.',
      address: '',
      phone: '',
      owner: 'Pemilik',
      isDemo: false,
      units: [...DEFAULT_UNITS],
      coverDays: 7,
      leadDays: 2,
      expiryWarnDays: 14,
    },
    categories: CATEGORIES.map((c) => ({ ...c })),
    products: [],
    suppliers: [],
    sales: [],
    purchases: [],
    movements: [],
    shelves: [],
    batches: [],
    activity: [],
  }
}

/** Lengkapi state lama (versi sebelumnya) dengan field baru. */
export function migrateState(raw: Partial<AppState>): AppState {
  const e = createEmptyState()
  const s: AppState = {
    ...e,
    ...(raw as AppState),
    settings: { ...e.settings, ...raw.settings },
    shelves: raw.shelves ?? [],
    batches: raw.batches ?? [],
    activity: raw.activity ?? [],
    version: STATE_VERSION,
  }
  return autoLayout(s)
}

interface SeedProduct {
  sku: string
  name: string
  cat: string
  cost: number
  price: number
  unit: string
  min: number
  /** stok akhir yang diinginkan (setelah seluruh riwayat demo) */
  target: number
  /** bobot popularitas penjualan */
  pop: number
  maxQty: number
}

const P: SeedProduct[] = [
  { sku: 'MKN-001', name: 'Indomie Goreng', cat: 'cat-snack', cost: 2800, price: 3500, unit: 'bungkus', min: 20, target: 85, pop: 10, maxQty: 5 },
  { sku: 'MKN-002', name: 'Mie Sedaap Soto', cat: 'cat-snack', cost: 2600, price: 3300, unit: 'bungkus', min: 20, target: 18, pop: 6, maxQty: 4 },
  { sku: 'MKN-003', name: 'Chitato Sapi Panggang 68 g', cat: 'cat-snack', cost: 9000, price: 11000, unit: 'pcs', min: 6, target: 14, pop: 3, maxQty: 2 },
  { sku: 'MKN-004', name: 'Biskuit Roma Kelapa', cat: 'cat-snack', cost: 7500, price: 9500, unit: 'pak', min: 6, target: 3, pop: 3, maxQty: 2 },
  { sku: 'MKN-005', name: 'Oreo Vanilla', cat: 'cat-snack', cost: 8000, price: 10000, unit: 'pak', min: 6, target: 0, pop: 3, maxQty: 2 },
  { sku: 'MNM-001', name: 'Aqua 600 ml', cat: 'cat-drink', cost: 2800, price: 4000, unit: 'botol', min: 24, target: 96, pop: 9, maxQty: 4 },
  { sku: 'MNM-002', name: 'Teh Pucuk Harum 350 ml', cat: 'cat-drink', cost: 3200, price: 4500, unit: 'botol', min: 12, target: 9, pop: 6, maxQty: 3 },
  { sku: 'MNM-003', name: 'Kopi Good Day Cappuccino', cat: 'cat-drink', cost: 1500, price: 2000, unit: 'sachet', min: 20, target: 60, pop: 7, maxQty: 5 },
  { sku: 'MNM-004', name: 'Susu UHT Ultra Milk 250 ml', cat: 'cat-drink', cost: 5200, price: 6500, unit: 'kotak', min: 12, target: 4, pop: 3, maxQty: 3 },
  { sku: 'MNM-005', name: 'Coca-Cola 390 ml', cat: 'cat-drink', cost: 4200, price: 6000, unit: 'botol', min: 12, target: 30, pop: 3, maxQty: 3 },
  { sku: 'SMB-001', name: 'Beras Premium 5 kg', cat: 'cat-staple', cost: 68000, price: 75000, unit: 'karung', min: 5, target: 11, pop: 1.5, maxQty: 1 },
  { sku: 'SMB-002', name: 'Gula Pasir 1 kg', cat: 'cat-staple', cost: 15500, price: 17500, unit: 'kg', min: 8, target: 6, pop: 3, maxQty: 2 },
  { sku: 'SMB-003', name: 'Minyak Goreng 1 L', cat: 'cat-staple', cost: 17500, price: 19500, unit: 'pouch', min: 8, target: 2, pop: 3, maxQty: 2 },
  { sku: 'SMB-004', name: 'Telur Ayam', cat: 'cat-staple', cost: 26000, price: 29000, unit: 'kg', min: 5, target: 9, pop: 3, maxQty: 2 },
  { sku: 'SMB-005', name: 'Tepung Terigu 1 kg', cat: 'cat-staple', cost: 11500, price: 13500, unit: 'kg', min: 6, target: 15, pop: 1.5, maxQty: 2 },
  { sku: 'SMB-006', name: 'Kecap Manis 275 ml', cat: 'cat-staple', cost: 12000, price: 14000, unit: 'botol', min: 4, target: 0, pop: 1.5, maxQty: 1 },
  { sku: 'PRT-001', name: 'Sabun Mandi Lifebuoy', cat: 'cat-body', cost: 3000, price: 4000, unit: 'pcs', min: 10, target: 40, pop: 3, maxQty: 3 },
  { sku: 'PRT-002', name: 'Pasta Gigi Pepsodent 120 g', cat: 'cat-body', cost: 9500, price: 12000, unit: 'tube', min: 6, target: 5, pop: 2.5, maxQty: 2 },
  { sku: 'PRT-003', name: 'Shampoo Clear Sachet', cat: 'cat-body', cost: 1000, price: 1500, unit: 'sachet', min: 20, target: 55, pop: 4, maxQty: 5 },
  { sku: 'RMH-001', name: 'Deterjen Rinso 800 g', cat: 'cat-home', cost: 17000, price: 20000, unit: 'pcs', min: 5, target: 12, pop: 2, maxQty: 1 },
  { sku: 'RMH-002', name: 'Sabun Cuci Piring Sunlight 400 ml', cat: 'cat-home', cost: 8500, price: 10500, unit: 'pouch', min: 6, target: 2, pop: 2.5, maxQty: 2 },
  { sku: 'RMH-003', name: 'Obat Nyamuk Bakar', cat: 'cat-home', cost: 5000, price: 6500, unit: 'box', min: 6, target: 18, pop: 2, maxQty: 2 },
  { sku: 'RMH-004', name: 'Tisu Wajah 250 Lembar', cat: 'cat-home', cost: 9000, price: 12000, unit: 'pak', min: 6, target: 20, pop: 2, maxQty: 2 },
]

const PURCHASE_PLAN: { day: number; supplier: string; skus: string[]; frac: number; costDelta: number }[] = [
  { day: -22, supplier: 'Distributor Sumber Rejeki', skus: ['MKN-001', 'MKN-002', 'MNM-001', 'MNM-003'], frac: 0.3, costDelta: -0.02 },
  { day: -14, supplier: 'Agen Sembako Makmur', skus: ['SMB-001', 'SMB-002', 'SMB-004', 'SMB-005'], frac: 0.4, costDelta: 0.03 },
  { day: -9, supplier: 'Distributor Sumber Rejeki', skus: ['MNM-001', 'MNM-005', 'PRT-001', 'PRT-003', 'MKN-003'], frac: 0.35, costDelta: 0.04 },
  { day: -4, supplier: 'Grosir Rumah Tangga Jaya', skus: ['RMH-001', 'RMH-003', 'RMH-004', 'PRT-001'], frac: 0.4, costDelta: 0.02 },
]

const TRACKED = new Set(['MNM-004', 'SMB-004', 'MKN-004', 'MKN-003', 'MKN-005', 'SMB-006'])

function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface SaleEvent {
  kind: 'sale'
  at: Date
  items: { sku: string; qty: number }[]
  payment: PaymentMethod
  discountNominal: number
}
interface PurchaseEvent {
  kind: 'purchase'
  at: Date
  supplier: string
  items: { sku: string; qty: number; unitCost: number }[]
  note?: string
}

const at = (base: Date, dayOffset: number, h: number, m: number) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, h, m, Math.floor((m * 7) % 60))

/**
 * Membangun data demo yang konsisten: stok awal dihitung mundur dari stok akhir
 * yang diinginkan, lalu seluruh riwayat dimainkan ulang lewat fungsi bisnis yang
 * sama dengan yang dipakai aplikasi (checkout/createPurchase). Dengan begitu
 * stok, StockMovement, laporan, dan dashboard dijamin saling cocok.
 */
export function createDemoState(now = new Date()): AppState {
  const rng = mulberry32(20260815)
  const bySku = new Map(P.map((p) => [p.sku, p]))

  /* ---- 1. susun peristiwa penjualan ---- */
  const sales: SaleEvent[] = []
  const totalWeight = P.reduce((s, p) => s + p.pop, 0)
  const pick = () => {
    let r = rng() * totalWeight
    for (const p of P) {
      r -= p.pop
      if (r <= 0) return p
    }
    return P[0]
  }
  for (let d = -29; d <= 0; d++) {
    const day = at(now, d, 0, 0)
    const weekend = day.getDay() === 0 || day.getDay() === 6
    let n = 6 + Math.floor(rng() * 6) + (weekend ? 3 : 0)
    let maxMinutes = 21 * 60
    if (d === 0) {
      maxMinutes = now.getHours() * 60 + now.getMinutes() - 5
      n = maxMinutes > 7 * 60 ? Math.max(2, Math.round((n * (maxMinutes - 6 * 60)) / (15 * 60))) : 0
    }
    for (let i = 0; i < n; i++) {
      const minutes = 6 * 60 + Math.floor(rng() * (maxMinutes - 6 * 60))
      const k = 1 + Math.floor(rng() * 3.4)
      const chosen = new Map<string, number>()
      for (let j = 0; j < k; j++) {
        const p = pick()
        if (chosen.has(p.sku)) continue
        chosen.set(p.sku, 1 + Math.floor(rng() * p.maxQty))
      }
      const pr = rng()
      sales.push({
        kind: 'sale',
        at: at(now, d, Math.floor(minutes / 60), minutes % 60),
        items: [...chosen].map(([sku, qty]) => ({ sku, qty })),
        payment: pr < 0.58 ? 'Tunai' : pr < 0.84 ? 'QRIS' : pr < 0.95 ? 'Transfer' : 'Lainnya',
        discountNominal: rng() < 0.08 ? (1 + Math.floor(rng() * 4)) * 1000 : 0,
      })
    }
  }

  /* ---- 2. peristiwa pembelian + cek kelayakan stok ---- */
  const sold = new Map<string, number>()
  for (const s of sales) for (const i of s.items) sold.set(i.sku, (sold.get(i.sku) ?? 0) + i.qty)

  let purchases: PurchaseEvent[] = PURCHASE_PLAN.map((pl) => ({
    kind: 'purchase' as const,
    at: at(now, pl.day, 8, 30),
    supplier: pl.supplier,
    items: pl.skus.map((sku) => {
      const p = bySku.get(sku)!
      const unitCost = Math.round((p.cost * (1 + pl.costDelta)) / 100) * 100
      return { sku, qty: Math.max(2, Math.ceil((sold.get(sku) ?? 0) * pl.frac)), unitCost }
    }),
    note: 'Data demonstrasi',
  }))

  const initialFor = (sku: string, evs: PurchaseEvent[]) => {
    const p = bySku.get(sku)!
    const bought = evs.flatMap((e) => e.items).filter((i) => i.sku === sku).reduce((s, i) => s + i.qty, 0)
    return p.target + (sold.get(sku) ?? 0) - bought
  }
  // stok tidak boleh negatif di titik mana pun; jika terlanggar, batalkan pembelian produk itu
  for (const p of P) {
    const timeline = [...sales.map((s) => ({ t: s.at.getTime(), d: -(s.items.find((i) => i.sku === p.sku)?.qty ?? 0) })),
      ...purchases.map((e) => ({ t: e.at.getTime(), d: e.items.find((i) => i.sku === p.sku)?.qty ?? 0 }))]
      .filter((x) => x.d !== 0)
      .sort((a, b) => a.t - b.t)
    let run = initialFor(p.sku, purchases)
    let bad = run < 0
    for (const x of timeline) {
      run += x.d
      if (run < 0) bad = true
    }
    if (bad) {
      purchases = purchases.map((e) => ({ ...e, items: e.items.filter((i) => i.sku !== p.sku) }))
    }
  }
  purchases = purchases.filter((e) => e.items.length > 0)

  /* ---- 3. mainkan ulang ---- */
  let state = createEmptyState()
  state.settings = {
    ...state.settings,
    name: 'Warung Berkah',
    tagline: 'Belanja Mudah, Stok Selalu Terpantau.',
    address: 'Jl. Melati No. 12, Sleman, DI Yogyakarta',
    phone: '0812-3456-7890',
    owner: 'Bu Sari',
    isDemo: true,
  }
  const startAt = at(now, -30, 8, 0)
  for (const sp of P) {
    const input: ProductInput = {
      sku: sp.sku,
      name: sp.name,
      categoryId: sp.cat,
      cost: sp.cost,
      price: sp.price,
      stock: initialFor(sp.sku, purchases),
      minStock: sp.min,
      unit: sp.unit,
      active: true,
      barcode: `8999${String(100000 + P.indexOf(sp) * 7919).padStart(9, '0')}`,
      trackExpiry: TRACKED.has(sp.sku),
    }
    const r = addProduct(state, input, startAt)
    if (r.ok) state = r.state
  }
  const idOf = (sku: string) => state.products.find((p) => p.sku === sku)!.id
  const skuPrice = (sku: string) => bySku.get(sku)!.price

  const events = [...sales, ...purchases].sort((a, b) => a.at.getTime() - b.at.getTime())
  for (const ev of events) {
    if (ev.kind === 'sale') {
      const sub = calcSubtotal(ev.items.map((i) => ({ price: skuPrice(i.sku), qty: i.qty })))
      const disc = calcDiscount(sub, ev.discountNominal ? { type: 'nominal', value: ev.discountNominal } : null)
      const total = calcTotal(sub, disc)
      const r = checkout(state, {
        items: ev.items.map((i) => ({ productId: idOf(i.sku), qty: i.qty })),
        discount: disc ? { type: 'nominal', value: disc } : null,
        payment: ev.payment,
        cashReceived: ev.payment === 'Tunai' ? Math.ceil(total / 5000) * 5000 + (rng() < 0.3 ? 5000 : 0) : undefined,
        now: ev.at,
        demo: true,
      })
      if (!r.ok) throw new Error(`Seed penjualan gagal: ${r.error}`)
      state = r.state
    } else {
      const r = createPurchase(state, {
        supplierName: ev.supplier,
        date: ev.at,
        note: ev.note,
        items: ev.items.map((i) => ({ productId: idOf(i.sku), qty: i.qty, unitCost: i.unitCost, expiryDate: TRACKED.has(i.sku) ? toDateInput(addDays(ev.at, 120)) : undefined })),
        updateCost: true,
        demo: true,
      })
      if (!r.ok) throw new Error(`Seed pembelian gagal: ${r.error}`)
      state = r.state
    }
  }
  // batch kedaluwarsa demo: jumlah total tiap produk = stok sekarang
  const plan: Record<string, [number, number][]> = {
    'MNM-004': [[1, 4], [3, 45]],
    'SMB-004': [[2, -3], [7, 12]],
    'MKN-004': [[3, 20]],
    'MKN-003': [[4, 6], [10, 90]],
  }
  const batches = Object.entries(plan).flatMap(([sku, parts]) => {
    const p = state.products.find((x) => x.sku === sku)!
    if (parts.reduce((a, [q]) => a + q, 0) !== p.stock) return []
    return parts.map(([qty, d]) => ({ id: uid(), productId: p.id, productName: p.name, qty, initialQty: qty, expiryDate: toDateInput(addDays(now, d)), receivedAt: addDays(now, -10).toISOString(), ref: 'DEMO' }))
  })
  state = { ...state, batches }
  state = autoLayout(state)
  state = withLog(state, 'system', 'Data demonstrasi Warung Berkah dimuat', now)
  return state
}

export type { Product }
