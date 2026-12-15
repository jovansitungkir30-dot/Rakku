import { useMemo, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, Chip, EmptyState, Modal, NumberInput, PageHeader, SearchInput, cn } from '../components/ui.tsx'
import { ProductArt } from '../components/ProductArt.tsx'
import { formatDateTime } from '../lib/format.ts'

interface Row {
  physical: number | ''
  reason: string
}
const REASONS = ['Salah hitung', 'Barang rusak', 'Barang hilang', 'Retur / dikembalikan', 'Pencatatan terlewat', 'Bonus dari supplier']

export function OpnamePage() {
  const { state, applyOpname } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [onlyDiff, setOnlyDiff] = useState(false)
  const [rows, setRows] = useState<Record<string, Row>>({})
  const [confirm, setConfirm] = useState(false)

  const catById = new Map(state.categories.map((c) => [c.id, c]))
  const list = useMemo(() => {
    const n = q.trim().toLowerCase()
    return state.products
      .filter((p) => (cat === 'all' || p.categoryId === cat) && (!n || p.name.toLowerCase().includes(n) || p.sku.toLowerCase().includes(n)))
      .filter((p) => !onlyDiff || (rows[p.id] && rows[p.id].physical !== '' && rows[p.id].physical !== p.stock))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  }, [state.products, q, cat, onlyDiff, rows])

  const diffs = state.products
    .map((p) => ({ p, r: rows[p.id] }))
    .filter((x) => x.r && x.r.physical !== '' && x.r.physical !== x.p.stock)
  const missingReason = diffs.filter((d) => !d.r.reason.trim())

  const set = (id: string, patch: Partial<Row>) => setRows((s) => ({ ...s, [id]: { ...(s[id] ?? { physical: '' as number | '', reason: '' }), ...patch } }))

  function apply() {
    const r = applyOpname(diffs.map((d) => ({ productId: d.p.id, physical: d.r.physical as number, reason: d.r.reason })))
    setConfirm(false)
    if (!r.ok) return toast(r.error, 'error')
    toast(`Opname ${r.data.ref} tersimpan: ${r.data.changed} produk disesuaikan`)
    setRows({})
  }

  const history = state.activity.filter((a) => a.kind === 'opname').slice(-8).reverse()

  return (
    <div className="space-y-4 pb-28">
      <PageHeader title="Stok Opname" subtitle="Bandingkan stok sistem dengan hitungan fisik. Stok baru berubah setelah Anda mengonfirmasi." pose="semangat" say="Hitung rak dengan teliti, ya. Semangat!" />

      <Card className="grid gap-3 p-3 sm:grid-cols-[1fr_14rem_auto] sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Cari produk atau SKU…" />
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori">
          <option value="all">Semua kategori</option>
          {state.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Chip active={onlyDiff} onClick={() => setOnlyDiff((v) => !v)}>Hanya yang berselisih</Chip>
      </Card>

      {list.length === 0 ? (
        <Card><EmptyState title="Produk tidak ditemukan" /></Card>
      ) : (
        <Card className="overflow-x-auto p-3 sm:p-4">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-mute">
                <th className="pb-2 font-semibold">Produk</th>
                <th className="pb-2 text-right font-semibold">Stok Sistem</th>
                <th className="w-32 pb-2 pl-3 font-semibold">Stok Fisik</th>
                <th className="pb-2 text-right font-semibold">Selisih</th>
                <th className="pb-2 pl-3 font-semibold">Alasan</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const r = rows[p.id]
                const diff = r && r.physical !== '' ? r.physical - p.stock : null
                return (
                  <tr key={p.id} className={cn('border-b border-line/60 last:border-0', diff ? 'bg-amber-soft/30' : '')}>
                    <td className="py-2">
                      <div className="flex items-center gap-2.5">
                        <ProductArt name={p.name} kind={catById.get(p.categoryId)?.kind ?? 'box'} image={p.image} size={32} />
                        <div><div className="font-semibold">{p.name}</div><div className="font-mono text-[11px] text-ink-mute">{p.sku}</div></div>
                      </div>
                    </td>
                    <td className="py-2 text-right font-bold">{p.stock} <span className="text-xs font-normal text-ink-mute">{p.unit}</span></td>
                    <td className="py-2 pl-3"><NumberInput value={r?.physical ?? ''} onChange={(v) => set(p.id, { physical: v })} placeholder="Hitung" aria-label={`Stok fisik ${p.name}`} /></td>
                    <td className={cn('py-2 text-right font-extrabold', diff === null ? 'text-ink-mute' : diff >= 0 ? 'text-brand-600' : 'text-red-600')}>{diff === null ? '—' : diff > 0 ? `+${diff}` : diff}</td>
                    <td className="py-2 pl-3">
                      {diff ? (
                        <input className={cn('input', !r.reason.trim() && 'invalid')} list="opname-reasons" value={r.reason} onChange={(e) => set(p.id, { reason: e.target.value })} placeholder="Wajib diisi" aria-label={`Alasan ${p.name}`} />
                      ) : (
                        <span className="text-xs text-ink-mute">{diff === 0 ? 'Sesuai' : ''}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <datalist id="opname-reasons">{REASONS.map((x) => <option key={x} value={x} />)}</datalist>
        </Card>
      )}

      {history.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-2 font-bold">Riwayat Opname</h2>
          <ul className="divide-y divide-line text-sm">
            {history.map((h) => <li key={h.id} className="flex justify-between gap-3 py-2"><span>{h.message}</span><span className="shrink-0 text-xs text-ink-mute">{formatDateTime(h.at)}</span></li>)}
          </ul>
        </Card>
      )}

      <div className="fixed inset-x-3 bottom-[4.5rem] z-30 lg:bottom-6 lg:left-72 lg:right-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-lift">
          <div className="text-sm">
            <b>{diffs.length}</b> produk berselisih
            {missingReason.length > 0 && <span className="ml-2 text-xs font-medium text-red-600">{missingReason.length} belum ada alasan</span>}
          </div>
          <div className="flex gap-2">
            {Object.keys(rows).length > 0 && <Button variant="ghost" size="sm" onClick={() => setRows({})}>Reset</Button>}
            <Button icon={<ClipboardCheck className="size-4" />} disabled={diffs.length === 0 || missingReason.length > 0} onClick={() => setConfirm(true)}>Tinjau & Konfirmasi</Button>
          </div>
        </div>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Konfirmasi Penyesuaian Stok" footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Kembali</Button><Button onClick={apply}>Terapkan Penyesuaian</Button></>}>
        <p className="mb-3 text-sm text-ink-soft">Stok berikut akan diubah dan dicatat di pergerakan stok:</p>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {diffs.map(({ p, r }) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="text-xs text-ink-soft">{r.reason}</div></div>
              <div className="shrink-0 text-right">
                <div>{p.stock} → <b>{r.physical as number}</b></div>
                <Badge tone={(r.physical as number) > p.stock ? 'ok' : 'critical'}>{(r.physical as number) - p.stock > 0 ? '+' : ''}{(r.physical as number) - p.stock}</Badge>
              </div>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  )
}
