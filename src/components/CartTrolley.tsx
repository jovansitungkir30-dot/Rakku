import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { ProductArt, hueOf } from './ProductArt.tsx'
import type { CategoryKind } from '../lib/types.ts'

export interface TrolleyLine { id: string; name: string; kind: CategoryKind; image?: string; qty: number }

const W = 320
const H = 190
const SPRITE = 56
const INK = '#55625c'

// posisi tumpukan di dalam keranjang: [tengah x, dasar y], dari baris bawah ke atas
const SLOTS: Array<[number, number]> = [
  [112, 127], [146, 127], [180, 127], [214, 127], [248, 127],
  [129, 102], [163, 102], [197, 102], [231, 102],
  [146, 77], [180, 77], [214, 77],
  [163, 52], [197, 52],
]

// sisi keranjang (perspektif dari depan-atas): rim depan lebih lebar dari dasar
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const frontX = (t: number, y: number) => {
  const k = (y - 52) / (130 - 52)
  return lerp(lerp(70, 95, k), lerp(290, 265, k), t)
}

/** Troli belanja besar: tiap produk di keranjang kasir muncul dan jatuh ke dalamnya. */
export function CartTrolley({ lines, count }: { lines: TrolleyLine[]; count: number }) {
  const shake = useAnimationControls()
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(W)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const scale = Math.min(1.4, Math.max(0.7, w / W))
  useEffect(() => {
    if (count > 0) void shake.start({ rotate: [0, -1.6, 1.1, -0.5, 0], transition: { duration: 0.45 } })
  }, [count, shake])

  const verticals = Array.from({ length: 9 }, (_, i) => i / 8)
  return (
    <div ref={box} className="w-full" style={{ height: H * scale }}>
    <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left', marginLeft: Math.max(0, (w - W * scale) / 2) }}>
    <motion.div animate={shake} style={{ width: W, height: H, transformOrigin: '50% 90%' }} className="relative" role="img" aria-label={`Troli berisi ${count} barang`}>
      {/* belakang: bayangan, gagang, dinding belakang */}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="absolute inset-0">
        <ellipse cx={180} cy={184} rx={118} ry={5} fill="#000" opacity={0.13} />
        <path d="M72 50 L42 24 L14 24" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 24 H32" stroke="#12805a" strokeWidth={8} strokeLinecap="round" />
        <polygon points="84,40 276,40 258,122 102,122" fill="#12805a" opacity={0.07} stroke={INK} strokeWidth={2} strokeOpacity={0.55} />
        {verticals.map((t) => (
          <line key={t} x1={lerp(84, 276, t)} y1={40} x2={lerp(102, 258, t)} y2={122} stroke={INK} strokeOpacity={0.25} strokeWidth={1} />
        ))}
      </svg>

      {/* barang di dalam */}
      <AnimatePresence>
        {lines.slice(0, SLOTS.length).map((l, i) => {
          const [cx, by] = SLOTS[i]
          const tilt = ((hueOf(l.id) % 13) - 6) * 1.2
          return (
            <motion.div
              key={l.id}
              className="absolute"
              style={{ left: cx - SPRITE / 2, top: by - SPRITE, width: SPRITE, height: SPRITE }}
              initial={{ y: -150, opacity: 0, rotate: tilt - 40, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, rotate: tilt, scale: 1 }}
              exit={{ y: -40, opacity: 0, scale: 0.4, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 260, damping: 14, mass: 0.9 }}
            >
              <ProductArt name={l.name} kind={l.kind} image={l.image} size={SPRITE} />
              {l.qty > 1 && (
                <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-extrabold text-white ring-2 ring-white">×{l.qty}</span>
              )}
            </motion.div>
          )
        })}
      </AnimatePresence>

      {/* depan: dinding kawat, rim, rangka, roda */}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="pointer-events-none absolute inset-0">
        <polygon points="70,52 290,52 265,130 95,130" fill="#ffffff" opacity={0.2} />
        {verticals.map((t) => (
          <line key={t} x1={frontX(t, 52)} y1={52} x2={frontX(t, 130)} y2={130} stroke={INK} strokeOpacity={0.5} strokeWidth={1.3} />
        ))}
        {[78, 104].map((y) => (
          <line key={y} x1={frontX(0, y)} y1={y} x2={frontX(1, y)} y2={y} stroke={INK} strokeOpacity={0.5} strokeWidth={1.3} />
        ))}
        <polygon points="70,52 290,52 265,130 95,130" fill="none" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
        <line x1={70} y1={52} x2={84} y2={40} stroke={INK} strokeWidth={2.5} />
        <line x1={290} y1={52} x2={276} y2={40} stroke={INK} strokeWidth={2.5} />
        <line x1={84} y1={40} x2={276} y2={40} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <line x1={95} y1={130} x2={112} y2={160} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        <line x1={265} y1={130} x2={248} y2={160} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        <line x1={112} y1={160} x2={248} y2={160} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {[112, 248].map((x) => (
          <g key={x}>
            <circle cx={x} cy={169} r={12} fill="#2f353a" />
            <circle cx={x} cy={169} r={5} fill="#aab4ba" />
            <circle cx={x} cy={169} r={1.8} fill="#2f353a" />
          </g>
        ))}
      </svg>

      <motion.span
        key={count}
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 12 }}
        className="absolute right-1 top-0 grid h-8 min-w-8 place-items-center rounded-full bg-brand-600 px-2 text-sm font-extrabold text-white shadow-lift ring-2 ring-white"
      >
        {count}
      </motion.span>
    </motion.div>
    </div>
    </div>
  )
}
