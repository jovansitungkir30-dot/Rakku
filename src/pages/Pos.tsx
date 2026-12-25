import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Banknote, CheckCircle2, CreditCard, Minus, Plus, QrCode, ScanLine, ShoppingBag, Trash2, Wallet } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Button, Card, Chip, EmptyState, IconButton, Modal, NumberInput, SearchInput, StatusBadge, cn } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { Mascot } from '../components/Mascot.tsx'
import { CartTrolley } from '../components/CartTrolley.tsx'
import { ReceiptModal } from '../components/Receipt.tsx'
import { BarcodeScanner } from '../components/BarcodeScanner.tsx'
import { PAYMENT_METHODS, calcChange, calcDiscount, calcSubtotal, calcTotal, cashSuggestions, stockStatus } from '../lib/calc.ts'
import type { Discount } from '../lib/calc.ts'
import { formatRupiah } from '../lib/format.ts'
import type { PaymentMethod, Product, Sale } from '../lib/types.ts'

const PAY_ICON: Record<PaymentMethod, typeof Wallet> = { Tunai: Banknote, QRIS: QrCode, Transfer: CreditCard, Lainnya: Wallet }

export function PosPage() {
  const { state, checkout } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [cart, setCart] = useState<Record<string, number>>({})
  const [dType, setDType] = useState<Discount['type']>('nominal')
  const [dValue, setDValue] = useState<number | ''>('')
  const [payment, setPayment] = useState<PaymentMethod>('Tunai')
  const [cash, setCash] = useState<number | ''>('')
  const [confirm, setConfirm] = useState(false)
  const [done, setDone] = useState<Sale | null>(null)
  const [receipt, setReceipt] = useState(false)
  const [cartOpen, setCartOpen] = useState(false) // mobile
  const [code, setCode] = useState('')
  const [scanOpen, setScanOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  const catById = useMemo(() => new Map(state.categories.map((c) => [c.id, c])), [state.categories])
  const byId = useMemo(() => new Map(state.products.map((p) => [p.id, p])), [state.products])

  const products = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return state.products
      .filter((p) => p.active)
      .filter((p) => cat === 'all' || p.categoryId === cat)
      .filter((p) => !needle || p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  }, [state.products, q, cat])

  // buang item keranjang yang produknya sudah hilang / nonaktif
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ p: byId.get(id), qty }))
    .filter((l): l is { p: Product; qty: number } => !!l.p && l.p.active)
  const subtotal = calcSubtotal(lines.map((l) => ({ price: l.p.price, qty: l.qty })))
  const discount = calcDiscount(subtotal, dValue === '' ? null : { type: dType, value: dValue })
  const total = calcTotal(subtotal, discount)
  const received = cash === '' ? 0 : cash
  const change = calcChange(total, received)
  const itemCount = lines.reduce((s, l) => s + l.qty, 0)
  const cashOk = payment !== 'Tunai' || received >= total
  const canPay = lines.length > 0 && total >= 0 && cashOk

  function add(p: Product) {
    const cur = cart[p.id] ?? 0
    if (p.stock <= 0) return toast(`${p.name} stok habis`, 'error')
    if (cur + 1 > p.stock) return toast(`Stok ${p.name} hanya ${p.stock} ${p.unit}`, 'warn')
    setCart((c) => ({ ...c, [p.id]: cur + 1 }))
  }
  function setQty(p: Product, qty: number) {
    if (qty <= 0) return remove(p.id)
    if (qty > p.stock) {
      toast(`Stok ${p.name} hanya ${p.stock} ${p.unit}`, 'warn')
      qty = p.stock
    }
    setCart((c) => ({ ...c, [p.id]: qty }))
  }
  const remove = (id: string) => setCart((c) => { const n = { ...c }; delete n[id]; return n })

  function scan(raw: string) {
    const c = raw.trim().toLowerCase()
    if (!c) return
    const p = state.products.find((x) => (x.barcode ?? '').toLowerCase() === c || x.sku.toLowerCase() === c)
    setCode('')
    if (!p) return toast(`Barcode ${raw.trim()} belum terdaftar. Tambahkan di Katalog Produk.`, 'error')
    if (!p.active) return toast(`${p.name} sedang nonaktif`, 'error')
    add(p)
    toast(`${p.name} ditambahkan`, 'info')
  }

  // pintasan keyboard: F2 cari, F4 barcode, F9 bayar
  const shortcutRef = useRef({ canPay, open: () => {} })
  shortcutRef.current = { canPay, open: () => setConfirm(true) }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus() }
      else if (e.key === 'F4') { e.preventDefault(); codeRef.current?.focus() }
      else if (e.key === 'F9') { e.preventDefault(); if (shortcutRef.current.canPay) shortcutRef.current.open() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function pay() {
    const r = checkout({
      items: lines.map((l) => ({ productId: l.p.id, qty: l.qty })),
      discount: dValue === '' ? null : { type: dType, value: dValue },
      payment,
      cashReceived: payment === 'Tunai' ? received : undefined,
    })
    setConfirm(false)
    if (!r.ok) return toast(r.error, 'error')
    setDone(r.data)
    setCart({}); setDValue(''); setCash(''); setCartOpen(false)
    toast(`Transaksi ${r.data.number} berhasil`)
  }

  const trolleyLines = lines.map((l) => ({ id: l.p.id, name: l.p.name, kind: catById.get(l.p.categoryId)?.kind ?? 'box', image: l.p.image, qty: l.qty }))

  const cartHead = (
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 font-bold"><ShoppingBag className="size-4 text-brand-600" />Keranjang <span className="text-sm font-normal text-ink-mute">({itemCount} item)</span></h2>
        {lines.length > 0 && <Button size="sm" variant="ghost" onClick={() => setCart({})}>Kosongkan</Button>}
      </div>
  )

  const cartLines = (
      <div className="scroll-thin min-h-[9rem] flex-1 overflow-y-auto px-3 py-2">
        {lines.length === 0 ? (
          <EmptyState pose="berikutnya" title="Berikutnya!" text="Keranjang masih kosong. Ketuk produk di sebelah kanan atau pindai barcode." />
        ) : (
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>
              {lines.map(({ p, qty }) => (
                <motion.li key={p.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex items-center gap-2.5 rounded-xl bg-cream-50 p-2 ring-1 ring-line">
                  <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-ink-soft">{formatRupiah(p.price)} × {qty} = <b className="text-ink">{formatRupiah(p.price * qty)}</b></div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button aria-label="Kurangi" onClick={() => setQty(p, qty - 1)} className="grid size-7 place-items-center rounded-lg border border-line bg-white hover:bg-cream-100 active:scale-95"><Minus className="size-3.5" /></button>
                    <input aria-label={`Jumlah ${p.name}`} className="w-9 rounded-md border border-transparent bg-transparent text-center text-sm font-bold outline-none focus:border-brand-400" inputMode="numeric" value={qty} onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, ''), 10); setQty(p, Number.isNaN(n) ? 1 : n) }} />
                    <button aria-label="Tambah" onClick={() => add(p)} className="grid size-7 place-items-center rounded-lg border border-line bg-white hover:bg-cream-100 active:scale-95"><Plus className="size-3.5" /></button>
                  </div>
                  <IconButton tip="Hapus" className="size-7 hover:bg-red-soft hover:text-red-600" onClick={() => remove(p.id)}><Trash2 className="size-3.5" /></IconButton>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
  )

  const cartPay = (
      <div className="space-y-3 border-t border-line p-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink-soft">Diskon</span>
          <div className="flex overflow-hidden rounded-lg border border-line text-xs font-semibold">
            {(['nominal', 'percent'] as const).map((t) => (
              <button key={t} onClick={() => setDType(t)} className={cn('px-2.5 py-1.5', dType === t ? 'bg-brand-600 text-white' : 'bg-white text-ink-soft')}>{t === 'nominal' ? 'Rp' : '%'}</button>
            ))}
          </div>
          <div className="flex-1"><NumberInput value={dValue} onChange={(v) => setDValue(dType === 'percent' && v !== '' ? Math.min(v, 100) : v)} placeholder="0" className="py-1.5" /></div>
        </div>

        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-ink-soft"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></div>
          {discount > 0 && <div className="flex justify-between text-brand-700"><span>Diskon{dType === 'percent' && dValue ? ` (${dValue}%)` : ''}</span><span>-{formatRupiah(discount)}</span></div>}
          <div className="flex items-baseline justify-between border-t border-dashed border-line pt-2"><span className="font-bold">Total</span><span className="text-2xl font-extrabold text-brand-700">{formatRupiah(total)}</span></div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {PAYMENT_METHODS.map((m) => {
            const Icon = PAY_ICON[m]
            return (
              <button key={m} onClick={() => setPayment(m)} aria-pressed={payment === m} className={cn('flex flex-col items-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition', payment === m ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line text-ink-soft hover:bg-cream-100')}>
                <Icon className="size-4" />{m}
              </button>
            )
          })}
        </div>

        {payment === 'Tunai' && (
          <div className="space-y-2">
            <NumberInput prefix="Rp" value={cash} onChange={setCash} placeholder="Uang diterima" aria-label="Uang diterima" />
            <div className="flex flex-wrap gap-1.5">
              {cashSuggestions(total).map((v) => <Chip key={v} onClick={() => setCash(v)}>{v === total ? 'Uang pas' : formatRupiah(v)}</Chip>)}
            </div>
            <div className={cn('flex justify-between rounded-xl px-3 py-2 text-sm font-semibold', received >= total && total > 0 ? 'bg-brand-50 text-brand-800' : 'bg-cream-100 text-ink-soft')}>
              <span>{received >= total || total === 0 ? 'Kembalian' : 'Kurang'}</span>
              <span>{formatRupiah(received >= total ? change : total - received)}</span>
            </div>
          </div>
        )}

        <Button size="lg" className="w-full" disabled={!canPay} onClick={() => setConfirm(true)} icon={<CheckCircle2 className="size-5" />}>Bayar {lines.length > 0 && formatRupiah(total)}</Button>
        <p className="text-center text-[11px] text-ink-mute">Pintasan: F2 cari · F4 barcode · F9 bayar</p>
      </div>
  )

  // lembar keranjang untuk layar kecil
  const cartPanel = (
    <div className="flex h-full flex-col">
      {cartHead}
      <div className="shrink-0 overflow-hidden border-b border-line bg-gradient-to-b from-brand-50 to-cream-50 pt-3">
        <CartTrolley count={itemCount} lines={trolleyLines} />
      </div>
      {cartLines}
      {cartPay}
    </div>
  )

  // layar lebar: troli besar jadi tampilan utama
  const cartMain = (
    <Card className="@container overflow-hidden">
      {cartHead}
      <div className="border-b border-line bg-gradient-to-b from-brand-100/70 via-brand-50 to-cream-50 px-4 pt-5">
        <CartTrolley count={itemCount} lines={trolleyLines} />
      </div>
      <div className="grid grid-cols-1 @2xl:grid-cols-[1fr_21rem]">
        <div className="flex max-h-[26rem] min-h-0 flex-col overflow-y-auto">{cartLines}</div>
        <div className="@2xl:border-l @2xl:border-line">{cartPay}</div>
      </div>
    </Card>
  )

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_24rem]">
      {/* kiri (layar lebar): troli besar */}
      <section className="hidden min-w-0 lg:block">{cartMain}</section>

      {/* kanan: pilih produk, versi ringkas */}
      <div className="scroll-thin min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
        <div className="lg:sticky lg:top-0 lg:z-10 lg:bg-cream-50 lg:pb-1">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row lg:flex-col">
          <SearchInput value={q} onChange={setQ} placeholder="Cari produk atau SKU… (F2)" className="sm:max-w-sm sm:flex-1 lg:max-w-none" inputRef={searchRef} />
          <form className="flex gap-2 sm:max-w-xs sm:flex-1 lg:max-w-none" onSubmit={(e) => { e.preventDefault(); scan(code) }}>
            <div className="relative flex-1">
              <ScanLine className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-mute" />
              <input ref={codeRef} className="input pl-9" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Barcode + Enter (F4)" aria-label="Barcode" inputMode="numeric" />
            </div>
            <button type="button" onClick={() => setScanOpen(true)} data-tip="Pindai dengan kamera" aria-label="Pindai dengan kamera" className="grid shrink-0 place-items-center rounded-xl border border-line bg-white px-3 text-ink-soft hover:bg-cream-100"><ScanLine className="size-4" /></button>
          </form>
        </div>
        <div className="scroll-thin -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>Semua</Chip>
          {state.categories.map((c) => <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>)}
        </div>
        </div>

        {products.length === 0 ? (
          <Card><EmptyState title="Produk tidak ditemukan" text="Coba kata kunci lain atau pilih kategori berbeda." /></Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 lg:gap-2">
            {products.map((p) => {
              const inCart = cart[p.id] ?? 0
              const left = p.stock - inCart
              const out = p.stock <= 0
              return (
                <motion.button
                  key={p.id}
                  whileTap={out ? undefined : { scale: 0.96 }}
                  onClick={() => add(p)}
                  disabled={out}
                  className={cn('relative flex flex-col rounded-2xl border bg-white p-3 text-left lg:p-2 shadow-soft transition', out ? 'cursor-not-allowed opacity-55' : 'hover:border-brand-300 hover:shadow-lift', inCart > 0 ? 'border-brand-500 ring-2 ring-brand-100' : 'border-line')}
                >
                  {inCart > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} key={inCart} className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{inCart}</motion.span>}
                  <div className="mb-2 grid h-20 place-items-center rounded-xl bg-cream-50 lg:mb-1.5 lg:h-14">
                    <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={60} ghost={out} className="lg:size-11!" />
                  </div>
                  <div className="line-clamp-2 min-h-8 text-[13px] font-semibold leading-4">{p.name}</div>
                  <div className="mt-1 text-sm font-extrabold text-brand-700">{formatRupiah(p.price)}</div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-ink-soft">Stok {left} {p.unit}</span>
                    {stockStatus(p.stock, p.minStock) !== 'ok' && <StatusBadge status={stockStatus(p.stock, p.minStock)} />}
                  </div>
                </motion.button>
              )
            })}
          </div>
        )}
      </div>

      {/* mobile cart bar + sheet */}
      <div className="fixed inset-x-3 bottom-[4.5rem] z-40 lg:hidden">
        {itemCount > 0 && (
          <motion.button initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => setCartOpen(true)} className="flex w-full items-center justify-between rounded-2xl bg-brand-600 px-4 py-3.5 text-white shadow-lift active:scale-[0.99]">
            <span className="flex items-center gap-2 text-sm font-bold"><ShoppingBag className="size-5" />{itemCount} item</span>
            <span className="text-sm font-extrabold">Lihat Keranjang · {formatRupiah(total)}</span>
          </motion.button>
        )}
      </div>
      <Modal open={cartOpen} onClose={() => setCartOpen(false)} size="md">
        <div className="-m-5 h-[80dvh]">{cartPanel}</div>
      </Modal>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Konfirmasi Pembayaran"
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Periksa Lagi</Button><Button onClick={pay}>Selesaikan Transaksi</Button></>}
      >
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 rounded-2xl bg-cream-50 pr-3 ring-1 ring-line">
            <Mascot pose={payment === 'Tunai' ? (change > 0 ? 'kembaliannya' : 'bayar-tunai') : 'beres'} size={110} />
            <p className="text-xs font-semibold text-ink-soft">{payment === 'Tunai' ? (change > 0 ? `Jangan lupa kembaliannya ${formatRupiah(change)}, ya!` : 'Uang pas, tinggal diterima. Cek totalnya dulu.') : 'Pembayaran non-tunai. Pastikan notifikasi pembayaran sudah masuk.'}</p>
          </div>
          <div className="flex justify-between"><span className="text-ink-soft">Jumlah item</span><b>{itemCount}</b></div>
          <div className="flex justify-between"><span className="text-ink-soft">Metode</span><b>{payment}</b></div>
          {discount > 0 && <div className="flex justify-between"><span className="text-ink-soft">Diskon</span><b>-{formatRupiah(discount)}</b></div>}
          <div className="flex justify-between border-t border-dashed border-line pt-2 text-base"><span className="font-bold">Total</span><b className="text-brand-700">{formatRupiah(total)}</b></div>
          {payment === 'Tunai' && <><div className="flex justify-between"><span className="text-ink-soft">Diterima</span><b>{formatRupiah(received)}</b></div><div className="flex justify-between"><span className="text-ink-soft">Kembalian</span><b>{formatRupiah(change)}</b></div></>}
        </div>
      </Modal>

      <Modal open={!!done && !receipt} onClose={() => setDone(null)} size="sm">
        {done && (
          <div className="text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }} className="-mb-1 flex justify-center"><Mascot pose="mokaseh" size={190} /></motion.div>
            <h3 className="flex items-center justify-center gap-1.5 text-lg font-extrabold"><CheckCircle2 className="size-5 text-brand-600" />Transaksi Berhasil!</h3>
            <p className="text-sm font-semibold text-brand-700">Mokaseh, sudah belanja di {state.settings.name}!</p>
            <p className="font-mono text-xs text-ink-mute">{done.number}</p>
            <div className="mt-4 rounded-2xl bg-cream-50 p-4 ring-1 ring-line">
              <div className="text-xs text-ink-soft">Total dibayar</div>
              <div className="text-3xl font-extrabold text-brand-700">{formatRupiah(done.total)}</div>
              {done.payment === 'Tunai' && <div className="mt-1 text-sm text-ink-soft">Kembalian <b className="text-ink">{formatRupiah(done.change ?? 0)}</b></div>}
            </div>
            <p className="mt-3 text-xs text-ink-soft">Stok, rak, dashboard, dan laporan sudah diperbarui.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setReceipt(true)}>Lihat Struk</Button>
              <Button onClick={() => setDone(null)}>Transaksi Baru</Button>
            </div>
          </div>
        )}
      </Modal>
      <BarcodeScanner open={scanOpen} onClose={() => setScanOpen(false)} onResult={(c) => { setScanOpen(false); scan(c) }} />
      <ReceiptModal sale={receipt ? done : null} settings={state.settings} onClose={() => { setReceipt(false); setDone(null) }} />
    </div>
  )
}
