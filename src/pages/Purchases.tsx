import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Ban, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, ConfirmDialog, EmptyState, Field, IconButton, NumberInput, PageHeader, cn } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { weightedAvgCost } from '../lib/calc.ts'
import { formatDate, formatRupiah, toDateInput } from '../lib/format.ts'
import type { Purchase } from '../lib/types.ts'

interface Line { productId: string; qty: number | ''; unitCost: number | ''; expiryDate: string }

export function PurchasesPage() {
  const { state, createPurchase, voidPurchase } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const loc = useLocation()
  const nav = useNavigate()
  const [supplier, setSupplier] = useState('')
  const [date, setDate] = useState(toDateInput(new Date()))
  const [note, setNote] = useState('')
  const [updateCost, setUpdateCost] = useState(true)
  const [lines, setLines] = useState<Line[]>([])
  const [pick, setPick] = useState('')
  const [err, setErr] = useState('')
  const [voiding, setVoiding] = useState<Purchase | null>(null)
  const [open, setOpen] = useState<string | null>(null)

  const byId = useMemo(() => new Map(state.products.map((p) => [p.id, p])), [state.products])
  const catById = useMemo(() => new Map(state.categories.map((c) => [c.id, c])), [state.categories])

  // ?produk=<id> → tambahkan baris otomatis (dari tombol "Tambah stok")
  useEffect(() => {
    const id = params.get('produk')
    if (!id) return
    const p = byId.get(id)
    if (p) {
      setLines((l) => (l.some((x) => x.productId === id) ? l : [...l, { productId: id, qty: Math.max(p.minStock * 2 - p.stock, 1), unitCost: p.cost || '', expiryDate: '' }]))
    }
    setParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // dari Rekomendasi Restok: daftar produk + jumlah
  useEffect(() => {
    const st = loc.state as { lines?: { productId: string; qty: number }[] } | null
    if (!st?.lines?.length) return
    setLines(st.lines.filter((l) => byId.has(l.productId)).map((l) => ({ productId: l.productId, qty: l.qty, unitCost: byId.get(l.productId)!.cost || '', expiryDate: '' })))
    nav(loc.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function addLine(id: string) {
    const p = byId.get(id)
    if (!p) return
    if (lines.some((l) => l.productId === id)) return toast(`${p.name} sudah ada di daftar`, 'warn')
    setLines((l) => [...l, { productId: id, qty: Math.max(p.minStock * 2 - p.stock, 1), unitCost: p.cost || '', expiryDate: '' }])
    setPick('')
  }
  const patch = (i: number, v: Partial<Line>) => setLines((l) => l.map((x, j) => (j === i ? { ...x, ...v } : x)))

  const total = lines.reduce((s, l) => s + (l.qty || 0) * (l.unitCost || 0), 0)

  function save() {
    setErr('')
    if (lines.some((l) => !l.qty || !l.unitCost)) return setErr('Lengkapi jumlah dan harga beli semua produk')
    const noExp = lines.find((l) => byId.get(l.productId)?.trackExpiry && !l.expiryDate)
    if (noExp) return setErr(`Isi tanggal kedaluwarsa untuk ${byId.get(noExp.productId)?.name}`)
    const d = new Date(`${date}T12:00:00`)
    const today = toDateInput(new Date())
    const at = date === today ? new Date() : d
    if (Number.isNaN(at.getTime()) || at.getTime() > Date.now() + 60_000) return setErr('Tanggal pembelian tidak valid')
    const r = createPurchase({
      supplierName: supplier,
      date: at,
      note,
      updateCost,
      items: lines.map((l) => ({ productId: l.productId, qty: l.qty as number, unitCost: l.unitCost as number, expiryDate: l.expiryDate || undefined })),
    })
    if (!r.ok) return setErr(r.error)
    toast(`Pembelian ${r.data.number} tersimpan — stok bertambah`)
    setLines([]); setNote(''); setSupplier('')
  }

  const history = useMemo(() => [...state.purchases].sort((a, b) => b.date.localeCompare(a.date)), [state.purchases])

  function doVoid() {
    if (!voiding) return
    const r = voidPurchase(voiding.id)
    if (r.ok) toast(`Pembelian ${voiding.number} dibatalkan, stok dikembalikan`)
    else toast(r.error, 'error')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Pembelian Barang" subtitle="Catat barang masuk dari supplier — stok & rak langsung bertambah." pose="pakai-kantong" say="Barang datang? Catat dulu di sini, baru masuk rak." />

      <Card className="p-5">
        <h2 className="mb-4 font-bold">Pembelian Baru</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Nama Supplier *">
            <input className="input" list="suppliers" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="cth. Toko Grosir Sumber Rejeki" />
            <datalist id="suppliers">{state.suppliers.map((s) => <option key={s.id} value={s.name} />)}</datalist>
          </Field>
          <Field label="Tanggal Pembelian">
            <input type="date" className="input" value={date} max={toDateInput(new Date())} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Catatan (opsional)"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="cth. nota #123" /></Field>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <select className="input max-w-xs" value={pick} onChange={(e) => addLine(e.target.value)} aria-label="Tambah produk">
              <option value="">+ Pilih produk untuk ditambahkan…</option>
              {state.categories.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {state.products.filter((p) => p.categoryId === c.id).map((p) => <option key={p.id} value={p.id}>{p.name} (stok {p.stock})</option>)}
                </optgroup>
              ))}
            </select>
          </div>

          {lines.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-cream-50 py-8 text-center text-sm text-ink-soft">Belum ada produk. Pilih produk di atas untuk mulai mencatat pembelian.</div>
          ) : (
            <div className="space-y-2">
              {lines.map((l, i) => {
                const p = byId.get(l.productId)
                if (!p) return null
                const newCost = updateCost && l.qty && l.unitCost ? weightedAvgCost(p.stock, p.cost, l.qty, l.unitCost) : null
                return (
                  <div key={l.productId} className="grid items-center gap-3 rounded-xl bg-cream-50 p-3 ring-1 ring-line sm:grid-cols-[1fr_7rem_10rem_9rem_auto]">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={36} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{p.name}</div>
                        <div className="text-xs text-ink-soft">Stok {p.stock} {p.unit} · modal {formatRupiah(p.cost)}</div>
                      </div>
                    </div>
                    <label><span className="sr-only">Jumlah</span><NumberInput value={l.qty} onChange={(v) => patch(i, { qty: v })} placeholder="Jumlah" aria-label={`Jumlah ${p.name}`} /></label>
                    <label><span className="sr-only">Harga beli</span><NumberInput prefix="Rp" value={l.unitCost} onChange={(v) => patch(i, { unitCost: v })} placeholder="Harga beli" aria-label={`Harga beli ${p.name}`} /></label>
                    <div className="text-right text-sm">
                      <div className="font-bold">{formatRupiah((l.qty || 0) * (l.unitCost || 0))}</div>
                      {newCost !== null && newCost !== p.cost && <div className="text-[11px] text-ink-mute">modal baru {formatRupiah(newCost)}</div>}
                    </div>
                    <IconButton tip="Hapus baris" className="hover:bg-red-soft hover:text-red-600" onClick={() => setLines((x) => x.filter((_, j) => j !== i))}><Trash2 className="size-4" /></IconButton>
                    {p.trackExpiry && (
                      <label className="flex items-center gap-2 text-xs font-semibold text-ink-soft sm:col-span-5">
                        Tanggal kedaluwarsa batch ini *
                        <input type="date" className="input max-w-[11rem]" value={l.expiryDate} onChange={(e) => patch(i, { expiryDate: e.target.value })} />
                      </label>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={updateCost} onChange={(e) => setUpdateCost(e.target.checked)} />
          <span><b className="font-semibold">Perbarui harga modal (rata-rata tertimbang)</b><span className="block text-xs text-ink-soft">Modal baru = (stok lama × modal lama + jumlah beli × harga beli) ÷ total stok. Harga jual tidak diubah otomatis.</span></span>
        </label>

        {err && <p className="mt-3 rounded-lg bg-red-soft px-3 py-2 text-sm font-medium text-red-700">{err}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div><span className="text-xs text-ink-soft">Total pembelian</span><div className="text-2xl font-extrabold text-brand-700">{formatRupiah(total)}</div></div>
          <Button size="lg" icon={<Plus className="size-5" />} disabled={lines.length === 0} onClick={save}>Simpan Pembelian</Button>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-bold">Riwayat Pembelian</h2>
        {history.length === 0 ? <EmptyState title="Belum ada pembelian" text="Pembelian yang disimpan akan tampil di sini." /> : (
          <ul className="divide-y divide-line">
            {history.map((pu) => (
              <li key={pu.id} className="py-3">
                <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === pu.id ? null : pu.id)}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold">{pu.number}</span>{pu.status === 'void' && <Badge tone="critical">Dibatalkan</Badge>}{pu.demo && <Badge tone="info">Demo</Badge>}</div>
                    <div className="text-sm text-ink-soft">{pu.supplierName} · {formatDate(pu.date)} · {pu.items.reduce((s, i) => s + i.qty, 0)} barang</div>
                  </div>
                  <b className={cn('text-sm', pu.status === 'void' && 'line-through opacity-50')}>{formatRupiah(pu.total)}</b>
                  <ChevronDown className={cn('size-4 text-ink-mute transition', open === pu.id && 'rotate-180')} />
                </button>
                {open === pu.id && (
                  <div className="mt-3 rounded-xl bg-cream-50 p-3 ring-1 ring-line">
                    <table className="w-full text-sm">
                      <tbody>
                        {pu.items.map((i) => <tr key={i.productId}><td className="py-1">{i.name}</td><td className="py-1 text-right text-ink-soft">{i.qty} × {formatRupiah(i.unitCost)}</td><td className="py-1 text-right font-semibold">{formatRupiah(i.qty * i.unitCost)}</td></tr>)}
                      </tbody>
                    </table>
                    {pu.note && <p className="mt-2 text-xs text-ink-soft">Catatan: {pu.note}</p>}
                    {pu.status === 'completed' && <div className="mt-3 flex justify-end"><Button size="sm" variant="secondary" icon={<Ban className="size-4" />} onClick={() => setVoiding(pu)}>Batalkan Pembelian</Button></div>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog open={!!voiding} danger title="Batalkan pembelian?" message={<>Stok produk akan dikurangi kembali sebesar jumlah pembelian {voiding?.number}. Harga modal tidak dikembalikan otomatis. Tindakan ini tercatat di pergerakan stok.</>} confirmLabel="Ya, batalkan" onConfirm={doVoid} onClose={() => setVoiding(null)} />
    </div>
  )
}
