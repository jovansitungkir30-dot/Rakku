import { useId } from 'react'
import type { ReactNode } from 'react'
import type { CategoryKind } from '../lib/types.ts'

export function hueOf(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360
  return h
}

interface Props {
  name: string
  kind: CategoryKind
  image?: string
  size?: number
  className?: string
  /** tampilkan versi pudar/kosong */
  ghost?: boolean
}

type Variant = 'bottle' | 'can' | 'carton' | 'sachet' | 'bag' | 'sack' | 'pouch' | 'eggs' | 'soap' | 'tube' | 'box' | 'tissue'

/** Pilih bentuk kemasan dari nama produk (fallback ke kategori). */
function variantOf(name: string, kind: CategoryKind): Variant {
  const n = name.toLowerCase()
  if (/telur/.test(n)) return 'eggs'
  if (/tisu|tissue/.test(n)) return 'tissue'
  if (/pasta gigi|odol/.test(n)) return 'tube'
  if (/sabun mandi|lifebuoy|batang/.test(n)) return 'soap'
  if (/sachet|kopi|good day/.test(n)) return 'sachet'
  if (/susu|uht|ultra milk/.test(n)) return 'carton'
  if (/coca|cola|fanta|sprite|kaleng/.test(n)) return 'can'
  if (/minyak|sunlight|cuci piring|pouch/.test(n)) return 'pouch'
  if (/beras|gula|tepung|karung/.test(n)) return 'sack'
  if (/rinso|deterjen|nyamuk|obat/.test(n)) return 'box'
  switch (kind) {
    case 'drink': return 'bottle'
    case 'staple': return 'sack'
    case 'body': return 'tube'
    case 'snack': return 'bag'
    default: return 'box'
  }
}

const GENERIC = new Set(['sabun', 'pasta', 'gigi', 'mandi', 'minyak', 'goreng', 'telur', 'ayam', 'tepung', 'terigu', 'gula', 'pasir', 'beras', 'premium', 'susu', 'uht', 'kopi', 'teh', 'kecap', 'manis', 'tisu', 'wajah', 'obat', 'nyamuk', 'bakar', 'cuci', 'piring', 'deterjen', 'shampoo', 'biskuit', 'mie', 'lembar', 'harum'])

const UNITS = new Set(['kg', 'g', 'gr', 'ml', 'l', 'lembar', 'pcs', 'pak'])

function brandOf(name: string): string {
  const words = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !UNITS.has(w.toLowerCase()))
  const w = words.find((x) => !GENERIC.has(x.toLowerCase())) ?? words[0] ?? name
  return w.toUpperCase().slice(0, 10)
}
const subOf = (name: string) => name.match(/\d+[.,]?\d*\s?(ml|kg|gr|g|l|lembar)\b/i)?.[0].toUpperCase() ?? ''

export function ProductArt({ name, kind, image, size = 48, className = '', ghost }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        width={size}
        height={size}
        loading="lazy"
        className={`rounded-lg object-cover ${ghost ? 'opacity-30 grayscale' : ''} ${className}`}
        style={{ width: size, height: size }}
      />
    )
  }
  const h = hueOf(name)
  const base = `hsl(${h} 64% 48%)`
  const light = `hsl(${h} 72% 70%)`
  const dark = `hsl(${h} 62% 30%)`
  const paper = `hsl(${h} 30% 98%)`
  const v = variantOf(name, kind)
  const brand = brandOf(name)
  const sub = subOf(name)
  const g = (s: string) => `${uid}${s}`
  const ref = (s: string) => `url(#${g(s)})`

  /** teks merek + ukuran di tengah label */
  const label = (x: number, y: number, w: number, rx = 2) => {
    const fs = Math.max(3.4, Math.min(7, (w - 3) / (brand.length * 0.66)))
    return (
      <g>
        <rect x={x} y={y} width={w} height={sub ? 14 : 11} rx={rx} fill={paper} />
        <rect x={x} y={y} width={w} height={2.2} rx={1} fill={base} />
        <text x={x + w / 2} y={y + 8} textAnchor="middle" fontSize={fs} fontWeight={800} fill={dark} fontFamily="system-ui, sans-serif">{brand}</text>
        {sub && <text x={x + w / 2} y={y + 12.2} textAnchor="middle" fontSize={3.3} fontWeight={700} fill={base} fontFamily="system-ui, sans-serif">{sub}</text>}
      </g>
    )
  }
  const shine = (x: number, y: number, hh: number, w = 2.4) => (
    <g>
      <rect x={x} y={y} width={w} height={hh} rx={w / 2} fill={ref('s')} />
      <circle cx={x + w / 2} cy={y + 2.2} r={w * 0.62} fill="#fff" opacity={0.85} />
    </g>
  )

  const crimp = (x: number, y: number, w: number) => (
    <g stroke={dark} strokeOpacity={0.35} strokeWidth={0.6}>
      {Array.from({ length: Math.floor(w / 2) }, (_, i) => <line key={i} x1={x + 1 + i * 2} y1={y} x2={x + 1 + i * 2} y2={y + 4.5} />)}
    </g>
  )

  let art: ReactNode
  switch (v) {
    case 'bottle':
      art = (
        <>
          <rect x={25.5} y={3} width={13} height={7} rx={2} fill={dark} />
          <path d="M27 10h10v4c0 2.5 7 4 7 10v33a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V24c0-6 7-7.5 7-10z" fill={ref('c')} />
          <rect x={20} y={28} width={24} height={sub ? 20 : 17} fill={paper} opacity={0.0} />
          {label(21, 29, 22)}
          {shine(22.5, 20, 34)}
          <rect x={20} y={55} width={24} height={2} rx={1} fill={dark} opacity={0.25} />
        </>
      )
      break
    case 'can':
      art = (
        <>
          <rect x={19} y={8} width={26} height={50} rx={3.5} fill={ref('c')} />
          <ellipse cx={32} cy={8.5} rx={13} ry={3} fill="#d9dfe4" />
          <ellipse cx={32} cy={8.5} rx={9.5} ry={2} fill="#aeb7be" />
          <rect x={29} y={6.8} width={6} height={2} rx={1} fill="#eef1f3" />
          <path d="M19 38c6-6 12 6 26 -2v6c-14 8-20-4-26 2z" fill="#fff" opacity={0.85} />
          {label(21, 20, 22)}
          {shine(22, 13, 38)}
          <rect x={19} y={55} width={26} height={3.5} rx={2} fill="#9aa4ab" />
        </>
      )
      break
    case 'carton':
      art = (
        <>
          <polygon points="22,13 27,6 44,6 46,13" fill={light} />
          <polygon points="18,18 22,13 46,13 40,18" fill={ref('t')} />
          <polygon points="40,18 46,13 46,53 40,58" fill={dark} opacity={0.75} />
          <rect x={18} y={18} width={22} height={40} fill={ref('f')} />
          {label(20, 28, 18)}
          <circle cx={29} cy={48} r={4.5} fill={paper} opacity={0.9} />
          <circle cx={29} cy={48} r={2.4} fill={base} />
          {shine(20, 20, 36, 2)}
        </>
      )
      break
    case 'sachet':
      art = (
        <>
          <path d="M14 8h36v48H14z" fill={ref('v')} />
          <rect x={14} y={8} width={36} height={5} fill={dark} opacity={0.35} />
          {crimp(14, 8.2, 36)}
          <rect x={14} y={51} width={36} height={5} fill={dark} opacity={0.35} />
          {crimp(14, 51.2, 36)}
          {label(18, 22, 28)}
          <circle cx={32} cy={44} r={4} fill={paper} opacity={0.85} />
          {shine(17, 14, 36)}
        </>
      )
      break
    case 'bag':
      art = (
        <>
          <path d="M11 8h42l-2 6c3 10 3 26 0 36l2 6H11l2-6c-3-10-3-26 0-36z" fill={ref('v')} />
          <path d="M11 8h42l-.7 2H11.7z" fill={dark} opacity={0.5} />
          <rect x={11.6} y={8} width={40.8} height={5} fill={dark} opacity={0.3} />
          {crimp(12, 8.2, 40)}
          <rect x={12.6} y={51} width={38.8} height={5} fill={dark} opacity={0.3} />
          {crimp(13, 51.2, 38)}
          <ellipse cx={32} cy={33} rx={15} ry={11} fill={paper} />
          <ellipse cx={32} cy={33} rx={15} ry={11} fill="none" stroke={base} strokeWidth={1.2} />
          <text x={32} y={sub ? 32 : 34.5} textAnchor="middle" fontSize={Math.max(3.4, Math.min(7.5, 24 / (brand.length * 0.66)))} fontWeight={800} fill={dark} fontFamily="system-ui, sans-serif">{brand}</text>
          {sub && <text x={32} y={38} textAnchor="middle" fontSize={3.4} fontWeight={700} fill={base} fontFamily="system-ui, sans-serif">{sub}</text>}
          {shine(15, 16, 30, 2.6)}
        </>
      )
      break
    case 'sack':
      art = (
        <>
          <path d="M14 14c5-4 31-4 36 0l5 10c1.5 12 1 25-2 32a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3c-3-7-3-20-2-32z" fill={ref('v')} />
          <path d="M20 10c4-5 20-5 24 0l-2 6c-6 2-14 2-20 0z" fill={dark} opacity={0.6} />
          <path d="M26 15c4 1.5 8 1.5 12 0" stroke="#e8d9b0" strokeWidth={1.4} fill="none" strokeLinecap="round" />
          <path d="M15 21c10 3 24 3 34 0" stroke={dark} strokeOpacity={0.4} strokeWidth={0.8} fill="none" strokeDasharray="1.6 1.4" />
          {label(17, 29, 30)}
          {shine(16, 26, 26, 2.6)}
        </>
      )
      break
    case 'pouch':
      art = (
        <>
          <rect x={26.5} y={4} width={11} height={7} rx={2} fill={dark} />
          <rect x={29} y={10} width={6} height={4} fill={light} />
          <path d="M16 15h32l2.5 40a4 4 0 0 1-4 4h-29a4 4 0 0 1-4-4z" fill={ref('v')} />
          <rect x={16} y={15} width={32} height={4} fill={dark} opacity={0.3} />
          {label(19, 26, 26)}
          <path d="M17 49c8-5 22 4 31-1l.8 8H16.2z" fill="#fff" opacity={0.3} />
          {shine(19, 22, 30)}
        </>
      )
      break
    case 'eggs':
      art = (
        <>
          <polygon points="9,38 55,38 51,58 13,58" fill="#c9ad7a" />
          <polygon points="9,38 55,38 54,42 10,42" fill="#b4975f" />
          {[[19, 33], [32, 31], [45, 33]].map(([cx, cy], i) => <ellipse key={`b${i}`} cx={cx} cy={cy} rx={7.5} ry={9.5} fill={ref('e')} />)}
          {[[24, 43], [40, 43]].map(([cx, cy], i) => <ellipse key={`f${i}`} cx={cx} cy={cy} rx={8} ry={10} fill={ref('e')} />)}
          <path d="M13 50h38l-1.5 8h-35z" fill="#d6bd8c" />
          <path d="M13 50h38" stroke="#a88a52" strokeWidth={1} />
          <ellipse cx={21} cy={39} rx={1.6} ry={3} fill="#fff" opacity={0.7} transform="rotate(20 21 39)" />
        </>
      )
      break
    case 'soap':
      art = (
        <>
          <path d="M10 30c0-5 4-8 9-8h26c5 0 9 3 9 8v14c0 5-4 8-9 8H19c-5 0-9-3-9-8z" fill={ref('f')} />
          <path d="M12 30c1-4 4-6 8-6h24c4 0 7 2 8 6z" fill="#fff" opacity={0.35} />
          <rect x={19} y={31} width={26} height={14} rx={4} fill={paper} opacity={0.92} />
          <text x={32} y={39.2} textAnchor="middle" fontSize={Math.max(3.4, Math.min(6.5, 22 / (brand.length * 0.66)))} fontWeight={800} fill={dark} fontFamily="system-ui, sans-serif">{brand}</text>
          <circle cx={32} cy={43} r={0.9} fill={base} />
          {shine(14, 28, 18, 2.2)}
        </>
      )
      break
    case 'tube':
      art = (
        <>
          <rect x={23} y={51} width={18} height={7} rx={2.5} fill={paper} />
          <rect x={23} y={51} width={18} height={2.4} fill={dark} opacity={0.2} />
          <path d="M17 11h30l-5 41H22z" fill={ref('v')} />
          <rect x={17} y={6} width={30} height={6} rx={1} fill={dark} opacity={0.4} />
          {crimp(17, 6.4, 30)}
          <polygon points="20.5,24 43.5,24 42,38 22,38" fill={paper} />
          <text x={32} y={31.6} textAnchor="middle" fontSize={Math.max(3.2, Math.min(6, 20 / (brand.length * 0.66)))} fontWeight={800} fill={dark} fontFamily="system-ui, sans-serif">{brand}</text>
          {sub && <text x={32} y={36} textAnchor="middle" fontSize={3.2} fontWeight={700} fill={base} fontFamily="system-ui, sans-serif">{sub}</text>}
          {shine(22, 14, 34)}
        </>
      )
      break
    case 'tissue':
      art = (
        <>
          <path d="M23 36c0-12 6-14 9-24 3 10 9 12 9 24z" fill="#fff" stroke="#e3e8ea" strokeWidth={0.8} />
          <path d="M28 34c1-7 3-9 4-14 1 5 3 7 4 14z" fill="#eef2f3" />
          <polygon points="10,36 22,30 54,30 48,36" fill={light} />
          <polygon points="48,36 54,30 54,54 48,60" fill={dark} opacity={0.7} />
          <rect x={10} y={36} width={38} height={24} fill={ref('f')} />
          {label(15, 41, 28)}
          {shine(12, 38, 20, 2)}
        </>
      )
      break
    default:
      art = (
        <>
          <polygon points="12,16 22,10 52,10 42,16" fill={light} />
          <polygon points="42,16 52,10 52,52 42,58" fill={dark} opacity={0.75} />
          <rect x={12} y={16} width={30} height={42} fill={ref('f')} />
          {label(15, 25, 24)}
          <path d="M12 46c8-5 20 4 30-1v13H12z" fill="#fff" opacity={0.28} />
          <circle cx={27} cy={50} r={3} fill={paper} opacity={0.9} />
          {shine(14, 18, 36, 2)}
        </>
      )
  }

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={name}
      data-art=""
      className={`${ghost ? 'opacity-25 grayscale' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <defs>
        {/* pencahayaan 3D: sorot specular dari kiri-atas pada seluruh siluet kemasan */}
        <filter id={g('fx')} filterUnits="userSpaceOnUse" x="0" y="0" width="64" height="64" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.7" result="bump" />
          <feSpecularLighting in="bump" surfaceScale="4" specularConstant="0.95" specularExponent="26" lightingColor="#ffffff" result="spec">
            <fePointLight x="12" y="2" z="34" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
          <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.85" k4="0" result="lit" />
          <feDropShadow in="lit" dx="0" dy="1.2" stdDeviation="0.9" floodColor="#000" floodOpacity="0.22" />
        </filter>
        <linearGradient id={g('s')} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={g('sh')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.38" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        {/* badan silinder: gelap di tepi, terang di sisi kiri-tengah */}
        <linearGradient id={g('c')} x1="0" x2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.25" stopColor={light} />
          <stop offset="0.55" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        {/* bidang datar bercahaya */}
        <linearGradient id={g('f')} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.6" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={g('t')} x1="0" x2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
        {/* kemasan plastik menggembung */}
        <linearGradient id={g('v')} x1="0" x2="1">
          <stop offset="0" stopColor={base} />
          <stop offset="0.3" stopColor={light} />
          <stop offset="0.7" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <radialGradient id={g('e')} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.7" stopColor="#f0d6aa" />
          <stop offset="1" stopColor="#d9b57d" />
        </radialGradient>
      </defs>
      <ellipse cx={32} cy={60.4} rx={21} ry={3.6} fill={ref('sh')} />
      <g filter={ref('fx')}>{art}</g>
    </svg>
  )
}
