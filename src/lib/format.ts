const rp = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})
const num = new Intl.NumberFormat('id-ID')

export const formatRupiah = (n: number): string => rp.format(Math.round(n)).replace(/\s/g, ' ')
export const formatNumber = (n: number): string => num.format(n)
export const formatCompactRp = (n: number): string => {
  const a = Math.abs(n)
  if (a >= 1_000_000) return `Rp${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`
  if (a >= 1_000) return `Rp${Math.round(n / 1_000).toLocaleString('id-ID')}rb`
  return `Rp${Math.round(n)}`
}

const d = (iso: string | Date, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: undefined, ...o }).format(
    typeof iso === 'string' ? new Date(iso) : iso,
  )

export const formatDate = (iso: string | Date) =>
  d(iso, { day: '2-digit', month: 'short', year: 'numeric' })
export const formatDateLong = (iso: string | Date) =>
  d(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const formatTime = (iso: string | Date) =>
  d(iso, { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':')
export const formatDateTime = (iso: string | Date) => `${formatDate(iso)}, ${formatTime(iso)}`

export const pad = (n: number, w = 2) => String(n).padStart(w, '0')

/** yyyy-mm-dd menurut zona waktu lokal */
export const toDateInput = (date: Date | string): string => {
  const x = typeof date === 'string' ? new Date(date) : date
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
}
export const dayKey = toDateInput

export const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())
export const addDays = (date: Date, n: number): Date => {
  const x = new Date(date)
  x.setDate(x.getDate() + n)
  return x
}
export const endOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} jam lalu`
  const dd = Math.floor(h / 24)
  return dd < 7 ? `${dd} hari lalu` : formatDate(iso)
}

export function toCsv(rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v)
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n')
}

export function downloadFile(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
