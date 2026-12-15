import type { AppState } from './types.ts'
import { stockStatus } from './calc.ts'
import { addDays, endOfDay, formatRupiah, startOfDay } from './format.ts'
import { summarize } from './report.ts'

export type HealthLevel = 'good' | 'attention' | 'action'
export interface Health {
  level: HealthLevel
  title: string
  reasons: { tone: 'ok' | 'warn' | 'bad'; text: string }[]
  availability: number
  critical: number
  trend: number | null
  slow: number
  profit7: number
}

/** Ringkasan kondisi toko berbasis aturan sederhana dari data aktual. */
export function computeHealth(state: AppState, now = new Date()): Health {
  const active = state.products.filter((p) => p.active)
  const statuses = active.map((p) => stockStatus(p.stock, p.minStock))
  const okCount = statuses.filter((s) => s === 'ok').length
  const critical = statuses.filter((s) => s === 'critical' || s === 'out').length
  const availability = active.length ? Math.round((okCount / active.length) * 100) : 100

  const today = startOfDay(now)
  const w1 = state.sales.filter((s) => s.status === 'completed' && new Date(s.createdAt) >= addDays(today, -6) && new Date(s.createdAt) <= endOfDay(now))
  const w0 = state.sales.filter((s) => s.status === 'completed' && new Date(s.createdAt) >= addDays(today, -13) && new Date(s.createdAt) < addDays(today, -6))
  const cur = summarize(w1)
  const prev = summarize(w0)
  const trend = prev.omzet > 0 ? Math.round(((cur.omzet - prev.omzet) / prev.omzet) * 100) : null

  const sold = new Set<string>()
  for (const s of state.sales) {
    if (s.status !== 'completed' || new Date(s.createdAt) < addDays(today, -13)) continue
    for (const i of s.items) sold.add(i.productId)
  }
  const slow = active.filter((p) => p.stock > 0 && !sold.has(p.id) && new Date(p.createdAt) < addDays(today, -13)).length

  const reasons: Health['reasons'] = []
  reasons.push({ tone: availability >= 80 ? 'ok' : availability >= 60 ? 'warn' : 'bad', text: `Ketersediaan stok ${availability}% (${okCount} dari ${active.length} produk aman).` })
  reasons.push({ tone: critical === 0 ? 'ok' : critical >= 4 ? 'bad' : 'warn', text: critical === 0 ? 'Tidak ada produk kritis atau habis.' : `${critical} produk kritis atau habis perlu segera direstok.` })
  if (trend === null) reasons.push({ tone: 'ok', text: 'Belum cukup data untuk membandingkan tren omzet.' })
  else reasons.push({ tone: trend >= -5 ? 'ok' : trend >= -20 ? 'warn' : 'bad', text: `Omzet 7 hari terakhir ${trend >= 0 ? 'naik' : 'turun'} ${Math.abs(trend)}% dibanding 7 hari sebelumnya.` })
  reasons.push({ tone: slow === 0 ? 'ok' : slow >= 3 ? 'warn' : 'ok', text: slow === 0 ? 'Semua produk bergerak dalam 14 hari terakhir.' : `${slow} produk bergerak lambat (tidak laku 14 hari).` })
  reasons.push({ tone: cur.profit > 0 ? 'ok' : 'warn', text: `Estimasi laba kotor 7 hari: ${formatRupiah(cur.profit)}.` })

  let level: HealthLevel = 'good'
  if (critical > 0 || availability < 80 || (trend !== null && trend < -10) || slow >= 3) level = 'attention'
  if ((critical >= 4) || availability < 50 || (trend !== null && trend < -30)) level = 'action'
  const title = { good: 'Kondisi operasional baik', attention: 'Perlu perhatian', action: 'Perlu tindakan' }[level]
  return { level, title, reasons, availability, critical, trend, slow, profit7: cur.profit }
}
