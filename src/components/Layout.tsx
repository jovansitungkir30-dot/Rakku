import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, Bell, Boxes, CalendarClock, ClipboardCheck, ClipboardList, LayoutDashboard, LineChart, Menu, PackageCheck, Repeat, Settings, ShoppingCart, Store, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useDerived } from '../lib/hooks.ts'
import { formatDateLong } from '../lib/format.ts'
import { Badge, cn } from './ui.tsx'
import { ProductArt } from './ProductArt.tsx'
import { GlobalSearch } from './GlobalSearch.tsx'
import { seenStock } from '../lib/seen.ts'

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/rak', label: 'Rak Interaktif', icon: Boxes },
  { to: '/kasir', label: 'Kasir', icon: ShoppingCart },
  { to: '/produk', label: 'Katalog Produk', icon: PackageCheck },
  { to: '/pembelian', label: 'Pembelian', icon: ClipboardList },
  { to: '/restok', label: 'Rekomendasi Restok', icon: Repeat },
  { to: '/opname', label: 'Stok Opname', icon: ClipboardCheck },
  { to: '/analitik', label: 'Analitik Produk', icon: LineChart },
  { to: '/kedaluwarsa', label: 'Kedaluwarsa', icon: CalendarClock },
  { to: '/laporan', label: 'Riwayat & Laporan', icon: BarChart3 },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]
const TITLES: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.to, n.label]))

function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
        <Boxes className="size-5" />
      </div>
      {!small && <span className="text-lg font-extrabold tracking-tight">Rak<span className="text-brand-600">Ku</span></span>}
    </div>
  )
}

function Sidebar() {
  const { state } = useStore()
  const { restock } = useDerived()
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-white lg:flex">
      <div className="px-5 pb-4 pt-5"><Logo /></div>
      <nav className="scroll-thin flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition', isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft hover:bg-cream-100 hover:text-ink')
            }
          >
            <n.icon className="size-[18px]" />
            <span className="flex-1">{n.label}</span>
            {n.to === '/rak' && restock.length > 0 && <Badge tone="low">{restock.length}</Badge>}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-2xl bg-cream-100 p-4">
        <div className="flex items-center gap-2 text-sm font-bold"><Store className="size-4 text-brand-600" />{state.settings.name}</div>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">{state.settings.tagline}</p>
      </div>
    </aside>
  )
}

function NotificationBell() {
  const { restock } = useDerived()
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const { catById } = useDerived()
  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen((o) => !o)} data-tip="Notifikasi restok" aria-label="Notifikasi restok" className="relative grid size-10 place-items-center rounded-xl border border-line bg-white text-ink-soft transition hover:bg-cream-100">
        <Bell className="size-[18px]" />
        {restock.length > 0 && <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{restock.length}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute right-0 top-12 z-40 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-white shadow-lift">
            <div className="border-b border-line px-4 py-3 text-sm font-bold">Perlu Restok ({restock.length})</div>
            <div className="scroll-thin max-h-80 overflow-y-auto p-2">
              {restock.length === 0 && <p className="p-4 text-center text-sm text-ink-soft">Semua stok aman 🎉</p>}
              {restock.map((p) => (
                <button key={p.id} onClick={() => { setOpen(false); nav(`/pembelian?produk=${p.id}`) }} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-cream-100">
                  <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-ink-soft">Sisa {p.stock} {p.unit} · min {p.minStock}</div>
                  </div>
                  <span className="text-xs font-semibold text-brand-600">Restok</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Topbar({ title }: { title: string }) {
  const { state } = useStore()
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-cream-50/90 px-4 py-3 backdrop-blur lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <div className="lg:hidden"><Logo small /></div>
        <div className="min-w-0">
          <div className="truncate text-base font-extrabold leading-tight sm:text-lg">{title}</div>
          <div className="hidden text-xs text-ink-soft sm:block">{formatDateLong(new Date())}</div>
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        {state.settings.isDemo && <Badge tone="info" className="hidden sm:inline-flex">Data Demo</Badge>}
        <GlobalSearch />
        <NotificationBell />
        <NavLink to="/pengaturan" className="flex items-center gap-2.5 rounded-xl border border-line bg-white py-1.5 pl-1.5 pr-3 transition hover:bg-cream-100">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">{state.settings.name.slice(0, 1).toUpperCase()}</span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block max-w-36 truncate text-sm font-bold">{state.settings.name}</span>
            <span className="block text-[11px] text-ink-soft">{state.settings.owner}</span>
          </span>
        </NavLink>
      </div>
    </header>
  )
}

function BottomNav() {
  const [more, setMore] = useState(false)
  const loc = useLocation()
  useEffect(() => setMore(false), [loc.pathname])
  const main = [NAV[0], NAV[1], NAV[2], NAV[3]]
  const rest = NAV.slice(4)
  const moreActive = rest.some((r) => loc.pathname.startsWith(r.to))
  return (
    <>
      <AnimatePresence>
        {more && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)} />
            <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-3 bottom-20 z-50 rounded-2xl border border-line bg-white p-2 shadow-lift lg:hidden">
              {rest.map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold', isActive ? 'bg-brand-50 text-brand-700' : 'text-ink-soft')}>
                  <n.icon className="size-5" />{n.label}
                </NavLink>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {main.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold', isActive ? 'text-brand-700' : 'text-ink-mute')}>
            <n.icon className="size-5" />
            {n.label.split(' ')[0]}
          </NavLink>
        ))}
        <button onClick={() => setMore((m) => !m)} className={cn('flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-semibold', moreActive || more ? 'text-brand-700' : 'text-ink-mute')}>
          {more ? <X className="size-5" /> : <Menu className="size-5" />}
          Lainnya
        </button>
      </nav>
    </>
  )
}

export function Layout() {
  const loc = useLocation()
  const title = useMemo(() => TITLES[loc.pathname] ?? 'RakKu', [loc.pathname])
  const { saveError, state } = useStore()
  useEffect(() => {
    for (const p of state.products) if (!seenStock.has(p.id)) seenStock.set(p.id, p.stock)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="min-h-dvh lg:pl-64">
      <Sidebar />
      <Topbar title={title} />
      {saveError && (
        <div className="bg-red-soft px-4 py-2 text-center text-xs font-semibold text-red-700">
          Penyimpanan lokal penuh — perubahan terbaru mungkin tidak tersimpan. Hapus foto produk besar atau reset data di Pengaturan.
        </div>
      )}
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-5 lg:px-8 lg:pb-10">
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          <Outlet />
        </motion.div>
      </main>
      <BottomNav />
    </div>
  )
}
