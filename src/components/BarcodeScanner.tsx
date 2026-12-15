import { useEffect, useRef, useState } from 'react'
import { Camera, ScanLine } from 'lucide-react'
import { Button, Modal } from './ui.tsx'

interface DetectorLike {
  detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>
}
type DetectorCtor = new (opts?: { formats?: string[] }) => DetectorLike

/** Pemindai barcode kamera (BarcodeDetector) dengan fallback input manual. */
export function BarcodeScanner({ open, onClose, onResult }: { open: boolean; onClose: () => void; onResult: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [msg, setMsg] = useState('')
  const [manual, setManual] = useState('')
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia

  useEffect(() => {
    if (!open) return
    setMsg('')
    setManual('')
    if (!supported) {
      setMsg('Browser/perangkat ini belum mendukung pemindaian kamera. Gunakan input manual di bawah.')
      return
    }
    let stream: MediaStream | null = null
    let timer = 0
    let stopped = false
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (stopped) return stream.getTracks().forEach((t) => t.stop())
        const v = video.current
        if (!v) return
        v.srcObject = stream
        await v.play()
        const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector
        const det = new Ctor()
        setMsg('Arahkan kamera ke barcode…')
        timer = window.setInterval(async () => {
          try {
            const found = await det.detect(v)
            if (found.length && found[0].rawValue) {
              window.clearInterval(timer)
              onResult(found[0].rawValue)
            }
          } catch {
            /* frame belum siap */
          }
        }, 350)
      } catch {
        setMsg('Izin kamera ditolak atau kamera tidak tersedia. Gunakan input manual di bawah.')
      }
    })()
    return () => {
      stopped = true
      window.clearInterval(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return (
    <Modal open={open} onClose={onClose} size="sm" title="Pindai Barcode">
      {supported && (
        <div className="relative mb-3 overflow-hidden rounded-2xl bg-ink">
          <video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" />
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-400/80 shadow-[0_0_8px_rgb(248_113_113)]" />
          <ScanLine className="pointer-events-none absolute right-3 top-3 size-5 text-white/70" />
        </div>
      )}
      {msg && <p className="mb-3 flex gap-2 text-xs text-ink-soft"><Camera className="mt-0.5 size-4 shrink-0" />{msg}</p>}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (manual.trim()) onResult(manual.trim())
        }}
      >
        <input className="input" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Ketik kode barcode" aria-label="Kode barcode manual" inputMode="numeric" />
        <Button type="submit">Cari</Button>
      </form>
    </Modal>
  )
}
