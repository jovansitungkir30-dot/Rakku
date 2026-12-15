import type { PaymentMethod, StockStatus } from './types.ts'

export interface Discount {
  type: 'nominal' | 'percent'
  value: number
}

/** Semua nilai uang adalah bilangan bulat rupiah. */
export const roundRp = (n: number): number => Math.round(n)

export function stockStatus(stock: number, min: number): StockStatus {
  if (stock <= 0) return 'out'
  if (stock <= Math.floor(min / 2)) return 'critical'
  if (stock <= min) return 'low'
  return 'ok'
}

export const needsRestock = (stock: number, min: number): boolean => stock <= min

export function calcSubtotal(items: { price: number; qty: number }[]): number {
  return items.reduce((s, i) => s + roundRp(i.price) * i.qty, 0)
}

/** Diskon dibulatkan ke rupiah penuh dan tidak boleh melebihi subtotal. */
export function calcDiscount(subtotal: number, d: Discount | null | undefined): number {
  if (!d || !Number.isFinite(d.value) || d.value <= 0) return 0
  const raw = d.type === 'percent' ? (subtotal * Math.min(d.value, 100)) / 100 : d.value
  return Math.max(0, Math.min(subtotal, roundRp(raw)))
}

export const calcTotal = (subtotal: number, discount: number): number =>
  Math.max(0, subtotal - discount)

export const calcChange = (total: number, received: number): number =>
  Math.max(0, received - total)

/** Harga modal rata-rata tertimbang setelah pembelian baru. */
export function weightedAvgCost(
  oldStock: number,
  oldCost: number,
  qty: number,
  unitCost: number,
): number {
  const base = Math.max(0, oldStock)
  const totalQty = base + qty
  if (totalQty <= 0) return roundRp(unitCost)
  return roundRp((base * oldCost + qty * unitCost) / totalQty)
}

/** Laba kotor satu penjualan = (harga jual - modal historis) x qty - diskon. */
export function saleGrossProfit(sale: {
  items: { price: number; cost: number; qty: number }[]
  discount: number
}): number {
  return sale.items.reduce((s, i) => s + (i.price - i.cost) * i.qty, 0) - sale.discount
}

export function saleItemCount(sale: { items: { qty: number }[] }): number {
  return sale.items.reduce((s, i) => s + i.qty, 0)
}

/** Jumlah slot rak yang terisi (dari total slot) berdasarkan stok. */
export function filledSlots(stock: number, min: number, slots: number): number {
  if (stock <= 0) return 0
  const capacity = Math.max(min * 3, 1)
  return Math.max(1, Math.min(slots, Math.round((stock / capacity) * slots)))
}

export const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'QRIS', 'Transfer', 'Lainnya']

/** Pembulatan uang diterima ke pecahan umum, untuk saran tombol cepat. */
export function cashSuggestions(total: number): number[] {
  if (total <= 0) return []
  const set = new Set<number>([total])
  for (const step of [5000, 10000, 50000, 100000]) {
    const v = Math.ceil(total / step) * step
    if (v >= total) set.add(v)
  }
  return [...set].sort((a, b) => a - b).slice(0, 4)
}
