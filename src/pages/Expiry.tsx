import { useMemo, useState } from 'react'
import { PackageMinus } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, Chip, EmptyState, Modal, PageHeader, Tabs } from '../components/ui.tsx'
import { daysUntil, expiryStatus } from '../lib/ops.ts'
import type { ExpiryStatus } from '../lib/ops.ts'
import { formatDate, formatDateTime } from '../lib/format.ts'
import type { Batch } from '../lib/types.ts'

type Tab = 'active' | 'history'

export function ExpiryPage() {
  const { state, disposeBatch } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('active')
  const [filter, setFilter] = useState<'all' | ExpiryStatus>('all')
  const [target, setTarget] = useState<Batch | null>(null)
  const [reason, setReason] = useState('Kedaluwarsa')
  const warn = state.settings.expiryWarnDays
  const today = new Date()

  const active = useMemo(
    () => state.batches.filter((b) => !b.disposedAt && b.qty > 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
    [state.batches],
  )
  const withStatus = active.map((b) => ({ b, st: expiryStatus(b.expiryDate, today, warn) }))
  const shown = withStatus.filter((x) => filter === 'all' || x.st === filter)
  const count = (s: ExpiryStatus) => withStatus.filter((x) => x.st === s).length
  const history = state.batches.filter((b) => b.disposedAt).sort((a, b) => b.disposedAt!.localeCompare(a.disposedAt!))
  const tracked = state.products.filter((p) => p.trackExpiry).length

  function dispose() {
    if (!target) return
    const r = disposeBatch(target.id, reason)
    if (!r.ok) return toast(r.error, 'error')
    toast(`${target.qty} unit ${target.productName} dikeluarkan dari stok`)
    setTarget(null)
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Kedaluwarsa" subtitle={`${tracked} produk dilacak tanggal kedaluwarsanya. Aktifkan di form produk, lalu isi tanggal saat mencatat pembelian.`} pose="kerjo-dulu" say="Barang mau kedaluwarsa? Rara ingatkan sebelum terlambat." />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'active', label: 'Batch Aktif' }, { id: 'history', label: 'Riwayat Dikeluarkan' }]} />

      {tab === 'active' && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4"><div className="text-xs font-semibold text-ink-soft">Kedaluwarsa</div><div className="text-2xl font-extrabold text-red-600">{count('expired')}</div></Card>
            <Card className="p-4"><div className="text-xs font-semibold text-ink-soft">Mendekati ({warn} hari)</div><div className="text-2xl font-extrabold text-amber-600">{count('near')}</div></Card>
            <Card className="p-4"><div className="text-xs font-semibold text-ink-soft">Aman</div><div className="text-2xl font-extrabold text-brand-600">{count('ok')}</div></Card>
          </div>
          <div className="flex flex-wrap gap-2">
            {([['all', 'Semua'], ['expired', 'Kedaluwarsa'], ['near', 'Mendekati'], ['ok', 'Aman']] as const).map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Chip>)}
          </div>
          <Card className="overflow-x-auto p-4">
            {shown.length === 0 ? (
              <EmptyState pose="beres" title="Tidak ada batch" text={tracked ? 'Tidak ada batch pada filter ini.' : 'Belum ada produk yang dilacak. Centang "Lacak kedaluwarsa" pada form produk.'} />
            ) : (
              <table className="w-full min-w-[36rem] text-sm">
                <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">Produk</th><th className="pb-2 font-semibold">Kedaluwarsa</th><th className="pb-2 text-right font-semibold">Sisa</th><th className="pb-2 pl-4 font-semibold">Status</th><th className="pb-2" /></tr></thead>
                <tbody>
                  {shown.map(({ b, st }) => {
                    const d = daysUntil(b.expiryDate, today)
                    return (
                      <tr key={b.id} className="border-b border-line/60 last:border-0">
                        <td className="py-2.5"><div className="font-semibold">{b.productName}</div><div className="text-[11px] text-ink-mute">Masuk {formatDate(b.receivedAt)}{b.ref && b.ref !== 'DEMO' ? ` · ${b.ref}` : ''}</div></td>
                        <td className="py-2.5">{formatDate(b.expiryDate)}</td>
                        <td className="py-2.5 text-right font-bold">{b.qty}</td>
                        <td className="py-2.5 pl-4"><Badge tone={st === 'expired' ? 'critical' : st === 'near' ? 'low' : 'ok'}>{st === 'expired' ? `Lewat ${-d} hari` : d === 0 ? 'Hari ini' : `${d} hari lagi`}</Badge></td>
                        <td className="py-2.5 text-right"><Button size="sm" variant={st === 'expired' ? 'danger' : 'secondary'} icon={<PackageMinus className="size-4" />} onClick={() => { setTarget(b); setReason(st === 'expired' ? 'Kedaluwarsa' : 'Rusak / ditarik') }}>Keluarkan</Button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}

      {tab === 'history' && (
        <Card className="overflow-x-auto p-4">
          {history.length === 0 ? (
            <EmptyState title="Belum ada yang dikeluarkan" text="Produk yang dikeluarkan dari stok akan tercatat di sini." />
          ) : (
            <table className="w-full min-w-[36rem] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-ink-mute"><th className="pb-2 font-semibold">Produk</th><th className="pb-2 font-semibold">Exp.</th><th className="pb-2 text-right font-semibold">Jumlah</th><th className="pb-2 pl-4 font-semibold">Alasan</th><th className="pb-2 text-right font-semibold">Waktu</th></tr></thead>
              <tbody>
                {history.map((b) => (
                  <tr key={b.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 font-semibold">{b.productName}</td><td className="py-2.5">{formatDate(b.expiryDate)}</td><td className="py-2.5 text-right font-bold">{b.disposedQty}</td><td className="py-2.5 pl-4">{b.disposeReason}</td><td className="py-2.5 text-right text-xs text-ink-soft">{formatDateTime(b.disposedAt!)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      <Modal open={!!target} onClose={() => setTarget(null)} size="sm" title="Keluarkan dari Stok" footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Batal</Button><Button variant="danger" onClick={dispose}>Keluarkan</Button></>}>
        {target && (
          <div className="space-y-3 text-sm">
            <p><b>{target.qty}</b> unit {target.productName} (exp. {formatDate(target.expiryDate)}) akan dikurangi dari stok dan dicatat sebagai pergerakan stok.</p>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan" aria-label="Alasan" />
          </div>
        )}
      </Modal>
    </div>
  )
}
