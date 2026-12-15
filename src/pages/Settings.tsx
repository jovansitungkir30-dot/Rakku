import { useEffect, useState } from 'react'
import { Database, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { useStore } from '../store/StoreContext.tsx'
import { useToast } from '../store/Toast.tsx'
import { Badge, Button, Card, ConfirmDialog, Field, NumberInput, PageHeader } from '../components/ui.tsx'
import type { StoreSettings } from '../lib/types.ts'

export function SettingsPage() {
  const { state, updateSettings, resetDemo, clearAll } = useStore()
  const toast = useToast()
  const [f, setF] = useState<StoreSettings>(state.settings)
  const [confirm, setConfirm] = useState<'reset' | 'clear' | null>(null)
  useEffect(() => setF(state.settings), [state.settings])
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setF((x) => ({ ...x, [k]: v }))

  function save() {
    if (!f.name.trim()) return toast('Nama toko wajib diisi', 'error')
    updateSettings({ name: f.name.trim(), tagline: f.tagline.trim(), address: f.address.trim(), phone: f.phone.trim(), owner: f.owner.trim() || 'Pemilik' })
    toast('Profil toko disimpan')
  }

  const [unit, setUnit] = useState('')
  const addUnit = () => {
    const u = unit.trim().toLowerCase()
    if (!u) return toast('Nama satuan wajib diisi', 'error')
    if (u.length > 15) return toast('Satuan maksimal 15 karakter', 'error')
    if (state.settings.units.includes(u)) return toast('Satuan sudah ada', 'error')
    updateSettings({ units: [...state.settings.units, u] })
    setUnit('')
    toast(`Satuan "${u}" ditambahkan`)
  }
  const removeUnit = (u: string) => {
    const used = state.products.filter((p) => p.unit.toLowerCase() === u).length
    if (used) return toast(`Satuan "${u}" dipakai ${used} produk`, 'error')
    updateSettings({ units: state.settings.units.filter((x) => x !== u) })
  }

  const bytes = new Blob([JSON.stringify(state)]).size

  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader title="Pengaturan" subtitle="Profil toko dan pengelolaan data." />

      <Card className="p-5">
        <h2 className="mb-4 font-bold">Profil Toko</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama Toko *"><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Nama Pemilik"><input className="input" value={f.owner} onChange={(e) => set('owner', e.target.value)} /></Field>
          <Field label="Tagline" className="sm:col-span-2"><input className="input" value={f.tagline} onChange={(e) => set('tagline', e.target.value)} /></Field>
          <Field label="Alamat (tampil di struk)" className="sm:col-span-2"><input className="input" value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
          <Field label="No. Telepon"><input className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        </div>
        <div className="mt-4 flex justify-end"><Button icon={<Save className="size-4" />} onClick={save}>Simpan Profil</Button></div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-1 font-bold">Satuan Produk</h2>
        <p className="mb-3 text-sm text-ink-soft">Daftar satuan yang muncul sebagai saran di form produk.</p>
        <div className="mb-3 flex flex-wrap gap-2">
          {state.settings.units.map((u) => <span key={u} className="inline-flex items-center gap-1 rounded-full bg-cream-100 py-1 pl-3 pr-1.5 text-xs font-semibold">{u}<button aria-label={`Hapus satuan ${u}`} onClick={() => removeUnit(u)} className="rounded-full p-0.5 hover:bg-cream-200"><X className="size-3" /></button></span>)}
        </div>
        <form className="flex max-w-xs gap-2" onSubmit={(e) => { e.preventDefault(); addUnit() }}><input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Satuan baru, cth. lusin" /><Button type="submit" size="sm" icon={<Plus className="size-4" />}>Tambah</Button></form>
        <div className="mt-4 max-w-xs"><Field label="Peringatan kedaluwarsa (hari sebelumnya)"><NumberInput value={state.settings.expiryWarnDays} onChange={(v) => v !== '' && v <= 365 && updateSettings({ expiryWarnDays: v })} /></Field></div>
      </Card>

      <Card className="p-5">
        <div className="mb-1 flex items-center gap-2"><Database className="size-4 text-brand-600" /><h2 className="font-bold">Data Aplikasi</h2>{state.settings.isDemo && <Badge tone="info">Mode Demo</Badge>}</div>
        <p className="text-sm text-ink-soft">Semua data tersimpan di browser ini (LocalStorage, ±{(bytes / 1024).toFixed(0)} KB): {state.products.length} produk, {state.sales.length} penjualan, {state.purchases.length} pembelian, {state.movements.length} pergerakan stok.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <div className="font-semibold">Reset ke data demonstrasi</div>
            <p className="mt-1 text-xs text-ink-soft">Mengganti seluruh data dengan contoh Warung Berkah (23 produk, 30 hari transaksi).</p>
            <Button className="mt-3" variant="secondary" size="sm" icon={<RotateCcw className="size-4" />} onClick={() => setConfirm('reset')}>Reset Data Demo</Button>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-soft/40 p-4">
            <div className="font-semibold">Mulai dari nol</div>
            <p className="mt-1 text-xs text-ink-soft">Hapus semua produk, transaksi, dan riwayat. Profil toko dipertahankan.</p>
            <Button className="mt-3" variant="danger" size="sm" icon={<Trash2 className="size-4" />} onClick={() => setConfirm('clear')}>Hapus Semua Data</Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirm === 'reset'}
        danger
        title="Reset ke data demo?"
        message="Seluruh data saat ini (produk, transaksi, pembelian) akan diganti dengan data demonstrasi. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, reset"
        onConfirm={() => { resetDemo(); toast('Data demonstrasi dimuat ulang') }}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        danger
        title="Hapus semua data?"
        message="Semua produk, transaksi, pembelian, dan riwayat stok akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Ya, hapus semua"
        onConfirm={() => { clearAll(); toast('Semua data dihapus. Mulai tambah produk pertama Anda!') }}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}
