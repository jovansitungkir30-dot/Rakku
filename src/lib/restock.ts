import type { AppState, Product } from './types.ts'
import { stockStatus } from './calc.ts'
import { addDays, startOfDay } from './format.ts'

export type RestockPriority = 'urgent' | 'soon' | 'watch'

export interface RestockRec {
  product: Product
  avgDaily: number
  daysLeft: number | null
  need: number
  qtyMin: number
  qtyMax: number
  priority: RestockPriority
  reason: string
}

/** Rata-rata unit terjual per hari pada jendela waktu terakhir (penjualan selesai saja). */
export function avgDailySales(state: AppState, p: Product, now = new Date(), windowDays = 14): number {
  const from = startOfDay(addDays(now, -(windowDays - 1))).getTime()
  const created = new Date(p.createdAt).getTime()
  const spanDays = Math.max(1, Math.min(windowDays, Math.ceil((now.getTime() - Math.max(from, created)) / 86400000)))
  let qty = 0
  for (const s of state.sales) {
    if (s.status !== 'completed') continue
    const t = new Date(s.createdAt).getTime()
    if (t < from) continue
    for (const i of s.items) if (i.productId === p.id) qty += i.qty
  }
  return qty / spanDays
}

/**
 * Rekomendasi restok berbasis aturan (bukan AI):
 * kebutuhan = rata-rata harian × (hari cakupan + waktu tunggu supplier) − stok saat ini.
 */
export function buildRestock(state: AppState, now = new Date()): RestockRec[] {
  const { coverDays, leadDays } = state.settings
  const horizon = coverDays + leadDays
  const out: RestockRec[] = []
  for (const p of state.products) {
    if (!p.active) continue
    const avg = avgDailySales(state, p, now)
    const daysLeft = avg > 0 ? p.stock / avg : null
    const target = Math.ceil(avg * horizon)
    const need = avg > 0 ? target - p.stock : p.minStock * 2 - p.stock
    const status = stockStatus(p.stock, p.minStock)
    if (need <= 0 || (avg === 0 && status === 'ok')) continue
    const qty = Math.max(1, Math.ceil(need))
    const qtyMax = Math.max(qty, Math.ceil(qty * 1.1))
    let priority: RestockPriority = 'watch'
    if (p.stock === 0 || status === 'critical' || (daysLeft !== null && daysLeft <= leadDays)) priority = 'urgent'
    else if (status === 'low' || (daysLeft !== null && daysLeft <= leadDays + 3)) priority = 'soon'
    // produk aman & jauh dari habis tidak perlu ditampilkan
    if (priority === 'watch' && status === 'ok' && daysLeft !== null && daysLeft > horizon * 0.75) continue
    const parts: string[] = []
    if (p.stock === 0) parts.push('Stok habis.')
    else parts.push(`Stok ${p.stock} ${p.unit}${p.stock <= p.minStock ? ` (di bawah/sama dengan minimum ${p.minStock})` : ''}.`)
    if (avg > 0) {
      parts.push(`Rata-rata terjual ${avg.toFixed(1)} ${p.unit}/hari, perkiraan habis ${daysLeft! < 1 ? 'hari ini' : `${Math.floor(daysLeft!)} hari lagi`}.`)
      parts.push(`Kebutuhan ${horizon} hari (${coverDays} hari + ${leadDays} hari waktu tunggu) ≈ ${target} ${p.unit}.`)
    } else {
      parts.push('Belum ada penjualan 14 hari terakhir; rekomendasi memakai 2× minimum stok.')
    }
    out.push({ product: p, avgDaily: avg, daysLeft, need, qtyMin: qty, qtyMax, priority, reason: parts.join(' ') })
  }
  const rank = { urgent: 0, soon: 1, watch: 2 }
  return out.sort((a, b) => rank[a.priority] - rank[b.priority] || (a.daysLeft ?? 1e9) - (b.daysLeft ?? 1e9))
}
