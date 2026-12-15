import { Download, FileDown, Printer, Share2 } from 'lucide-react'
import { Button, Modal } from './ui.tsx'
import type { Sale, StoreSettings } from '../lib/types.ts'
import { downloadFile, formatDateTime, formatRupiah } from '../lib/format.ts'

export function receiptText(sale: Sale, st: StoreSettings): string {
  const W = 32
  const line = '-'.repeat(W)
  const center = (s: string) => ' '.repeat(Math.max(0, Math.floor((W - s.length) / 2))) + s
  const lr = (l: string, r: string) => l + ' '.repeat(Math.max(1, W - l.length - r.length)) + r
  const out: string[] = [center(st.name.toUpperCase())]
  if (st.address) out.push(center(st.address.slice(0, W)))
  if (st.phone) out.push(center(st.phone))
  out.push(line, `No   : ${sale.number}`, `Tgl  : ${formatDateTime(sale.createdAt)}`, line)
  for (const i of sale.items) {
    out.push(i.name.slice(0, W))
    out.push(lr(`  ${i.qty} x ${formatRupiah(i.price)}`, formatRupiah(i.qty * i.price)))
  }
  out.push(line, lr('Subtotal', formatRupiah(sale.subtotal)))
  if (sale.discount) out.push(lr('Diskon', `-${formatRupiah(sale.discount)}`))
  out.push(lr('TOTAL', formatRupiah(sale.total)), lr('Bayar', sale.payment))
  if (sale.payment === 'Tunai') out.push(lr('Diterima', formatRupiah(sale.cashReceived ?? 0)), lr('Kembali', formatRupiah(sale.change ?? 0)))
  if (sale.status === 'void') out.push(line, center('*** DIBATALKAN ***'))
  out.push(line, center('Terima kasih sudah berbelanja!'), center(st.tagline.slice(0, W)))
  return out.join('\n')
}

export function Receipt({ sale, settings }: { sale: Sale; settings: StoreSettings }) {
  return (
    <div className="receipt print-area mx-auto w-full max-w-[300px] rounded-sm px-4 py-5 shadow-soft ring-1 ring-line" style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, rgba(0,0,0,0.012) 6px 7px)' }}>
      <div className="text-center">
        <div className="text-sm font-bold uppercase">{settings.name}</div>
        {settings.address && <div>{settings.address}</div>}
        {settings.phone && <div>{settings.phone}</div>}
      </div>
      <hr className="my-2 border-dashed border-black/40" />
      <div>No&nbsp;&nbsp;: {sale.number}</div>
      <div>Tgl&nbsp;&nbsp;: {formatDateTime(sale.createdAt)}</div>
      <hr className="my-2 border-dashed border-black/40" />
      {sale.items.map((i) => (
        <div key={i.productId} className="mb-1">
          <div>{i.name}</div>
          <div className="flex justify-between"><span>&nbsp;&nbsp;{i.qty} x {formatRupiah(i.price)}</span><span>{formatRupiah(i.qty * i.price)}</span></div>
        </div>
      ))}
      <hr className="my-2 border-dashed border-black/40" />
      <div className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(sale.subtotal)}</span></div>
      {sale.discount > 0 && <div className="flex justify-between"><span>Diskon</span><span>-{formatRupiah(sale.discount)}</span></div>}
      <div className="flex justify-between text-[13px] font-bold"><span>TOTAL</span><span>{formatRupiah(sale.total)}</span></div>
      <div className="flex justify-between"><span>Metode</span><span>{sale.payment}</span></div>
      {sale.payment === 'Tunai' && (
        <>
          <div className="flex justify-between"><span>Diterima</span><span>{formatRupiah(sale.cashReceived ?? 0)}</span></div>
          <div className="flex justify-between"><span>Kembali</span><span>{formatRupiah(sale.change ?? 0)}</span></div>
        </>
      )}
      {sale.status === 'void' && <div className="mt-2 text-center font-bold">*** DIBATALKAN ***</div>}
      <hr className="my-2 border-dashed border-black/40" />
      <div className="text-center">Terima kasih sudah berbelanja!<br />{settings.tagline}</div>
    </div>
  )
}

export function ReceiptModal({ sale, settings, onClose, title = 'Struk Transaksi' }: { sale: Sale | null; settings: StoreSettings; onClose: () => void; title?: string }) {
  return (
    <Modal
      open={!!sale}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        sale && (
          <>
            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <Button variant="secondary" icon={<Share2 className="size-4" />} onClick={() => navigator.share({ title: `Struk ${sale.number}`, text: receiptText(sale, settings) }).catch(() => {})}>Bagikan</Button>
            )}
            <Button variant="secondary" icon={<FileDown className="size-4" />} onClick={() => window.print()}>Simpan PDF</Button>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={() => downloadFile(`struk-${sale.number}.txt`, receiptText(sale, settings), 'text/plain;charset=utf-8')}>Unduh</Button>
            <Button icon={<Printer className="size-4" />} onClick={() => window.print()}>Cetak</Button>
          </>
        )
      }
    >
      {sale && <Receipt sale={sale} settings={settings} />}
      <p className="mt-3 text-center text-[11px] text-ink-mute">Untuk PDF: klik "Simpan PDF" lalu pilih tujuan "Simpan sebagai PDF" di dialog cetak.</p>
    </Modal>
  )
}
