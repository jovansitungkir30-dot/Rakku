import type { Sale } from './types.ts'
import { saleGrossProfit, saleItemCount } from './calc.ts'
import { addDays, dayKey, endOfDay, startOfDay } from './format.ts'

export const completed = (sales: Sale[]) => sales.filter((s) => s.status === 'completed')

export function inRange<T extends { createdAt?: string; date?: string }>(rows: T[], from: Date, to: Date): T[] {
  const a = from.getTime()
  const b = to.getTime()
  return rows.filter((r) => {
    const t = new Date((r.createdAt ?? r.date)!).getTime()
    return t >= a && t <= b
  })
}

export interface Summary {
  omzet: number
  count: number
  items: number
  profit: number
}

export function summarize(sales: Sale[]): Summary {
  const ok = completed(sales)
  return {
    omzet: ok.reduce((s, x) => s + x.total, 0),
    count: ok.length,
    items: ok.reduce((s, x) => s + saleItemCount(x), 0),
    profit: ok.reduce((s, x) => s + saleGrossProfit(x), 0),
  }
}

export interface Point {
  label: string
  omzet: number
  count: number
  profit: number
}

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function dailySeries(sales: Sale[], from: Date, to: Date): Point[] {
  const ok = completed(sales)
  const map = new Map<string, Point>()
  const days: Date[] = []
  for (let d = startOfDay(from); d <= to; d = addDays(d, 1)) {
    days.push(d)
    map.set(dayKey(d), { label: `${d.getDate()} ${MONTH[d.getMonth()]}`, omzet: 0, count: 0, profit: 0 })
  }
  for (const s of ok) {
    const p = map.get(dayKey(new Date(s.createdAt)))
    if (!p) continue
    p.omzet += s.total
    p.count += 1
    p.profit += saleGrossProfit(s)
  }
  return days.map((d) => map.get(dayKey(d))!)
}

export function hourlySeries(sales: Sale[], day: Date): Point[] {
  const key = dayKey(day)
  const pts: Point[] = Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, '0')}:00`, omzet: 0, count: 0, profit: 0 }))
  for (const s of completed(sales)) {
    const d = new Date(s.createdAt)
    if (dayKey(d) !== key) continue
    const p = pts[d.getHours()]
    p.omzet += s.total
    p.count += 1
    p.profit += saleGrossProfit(s)
  }
  return pts.slice(6, 23)
}

export interface TopProduct {
  productId: string
  name: string
  qty: number
  revenue: number
  profit: number
}

export function topProducts(sales: Sale[]): TopProduct[] {
  const m = new Map<string, TopProduct>()
  for (const s of completed(sales)) {
    for (const i of s.items) {
      const t = m.get(i.productId) ?? { productId: i.productId, name: i.name, qty: 0, revenue: 0, profit: 0 }
      t.qty += i.qty
      t.revenue += i.qty * i.price
      t.profit += i.qty * (i.price - i.cost)
      m.set(i.productId, t)
    }
  }
  return [...m.values()].sort((a, b) => b.qty - a.qty)
}

export { endOfDay, startOfDay }

export interface ProductStat {
  productId: string
  qty: number
  revenue: number
  profit: number
}

/** Statistik penjualan per produk (item penjualan selesai) pada daftar penjualan yang diberikan. */
export function productStats(sales: Sale[]): Map<string, ProductStat> {
  const m = new Map<string, ProductStat>()
  for (const s of completed(sales)) {
    for (const i of s.items) {
      const t = m.get(i.productId) ?? { productId: i.productId, qty: 0, revenue: 0, profit: 0 }
      t.qty += i.qty
      t.revenue += i.qty * i.price
      t.profit += i.qty * (i.price - i.cost)
      m.set(i.productId, t)
    }
  }
  return m
}
