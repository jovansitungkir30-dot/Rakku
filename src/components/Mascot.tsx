import { useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

/** Maskot RakKu: "Rara", kasir warung. Satu pose = satu foto di /public/mascot. */
export type Pose =
  | 'selamat-datang'
  | 'semangat'
  | 'kerjo-dulu'
  | 'cek-harga'
  | 'bayar-tunai'
  | 'kembaliannya'
  | 'mokaseh'
  | 'beres'
  | 'berikutnya'
  | 'pakai-kantong'

const ALT: Record<Pose, string> = {
  'selamat-datang': 'Rara menyambut dengan tangan terbuka',
  semangat: 'Rara mengepalkan tangan dan mengacungkan jempol',
  'kerjo-dulu': 'Rara mengusap keringat sambil tetap bekerja',
  'cek-harga': 'Rara memindai barcode barang',
  'bayar-tunai': 'Rara menerima uang tunai',
  kembaliannya: 'Rara menyerahkan uang kembalian',
  mokaseh: 'Rara mengucapkan terima kasih dengan tangan merapat',
  beres: 'Rara mengacungkan jempol, semua beres',
  berikutnya: 'Rara melambai memanggil pelanggan berikutnya',
  'pakai-kantong': 'Rara menawarkan kantong belanja',
}

export function Mascot({ pose, size = 96, float = true, className = '' }: { pose: Pose; size?: number; float?: boolean; className?: string }) {
  return (
    <motion.img
      src={`/mascot/${pose}.jpg`}
      alt={ALT[pose]}
      draggable={false}
      style={{ height: size, width: 'auto' }}
      className={`shrink-0 select-none object-contain mix-blend-multiply ${className}`}
      animate={float ? { y: [0, -4, 0] } : undefined}
      transition={float ? { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
      whileHover={{ rotate: [0, -5, 5, 0], scale: 1.06 }}
    />
  )
}

/** Gelembung ucapan di samping maskot. */
export function MascotBubble({ pose, size = 88, children, onClick }: { pose: Pose; size?: number; children: ReactNode; onClick?: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={onClick} disabled={!onClick} className={onClick ? 'cursor-pointer rounded-2xl' : 'cursor-default'} aria-label={onClick ? 'Colek Rara untuk tips lain' : undefined}>
        <Mascot pose={pose} size={size} />
      </button>
      <motion.div
        key={String(pose)}
        initial={{ opacity: 0, x: -8, scale: 0.96 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ type: 'spring', damping: 16, stiffness: 220 }}
        className="relative min-w-0 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm ring-1 ring-line"
      >
        <span className="absolute -left-1.5 bottom-3 size-3 rotate-45 bg-white ring-1 ring-line [clip-path:polygon(0_0,0_100%,100%_100%)]" aria-hidden />
        {children}
      </motion.div>
    </div>
  )
}

/** Tips warung yang berganti setiap maskot dicolek. */
export const WARUNG_TIPS: string[] = [
  'Barang yang cepat laku taruh setinggi mata pembeli, yang jarang laku di rak bawah.',
  'Catat setiap barang masuk di Pembelian supaya modal dan stok selalu akurat.',
  'Lakukan stok opname seminggu sekali. Selisih kecil lebih mudah dilacak daripada selisih besar.',
  'Produk yang ada tanggal kedaluwarsanya: aktifkan "Lacak kedaluwarsa" biar Rara yang ingatkan.',
  'Tekan F2 di kasir untuk cari produk, F4 untuk barcode, dan F9 untuk bayar. Lebih cepat tanpa mouse.',
  'Tekan Ctrl+K kapan saja untuk mencari produk atau transaksi dari halaman mana pun.',
  'Cek Rekomendasi Restok sebelum belanja ke grosir, jadi tidak ada yang kelebihan atau kehabisan.',
]

export function useTip(): [string, () => void] {
  const [i, setI] = useState(() => Math.floor(Math.random() * WARUNG_TIPS.length))
  return [WARUNG_TIPS[i], () => setI((n) => (n + 1) % WARUNG_TIPS.length)]
}
