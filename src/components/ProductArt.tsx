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

const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export function ProductArt({ name, kind, image, size = 48, className = '', ghost }: Props) {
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
  const body = `hsl(${h} 62% 52%)`
  const dark = `hsl(${h} 60% 38%)`
  const light = `hsl(${h} 70% 90%)`
  const label = initials(name)
  let shape
  switch (kind) {
    case 'drink':
      shape = (
        <>
          <rect x="19" y="3" width="10" height="6" rx="2" fill={dark} />
          <path d="M20 9h8l1 5c4 2 6 5 6 9v18a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V23c0-4 2-7 6-9z" fill={body} />
          <rect x="13" y="23" width="22" height="13" fill={light} />
          <text x="24" y="33" textAnchor="middle" fontSize="9" fontWeight="800" fill={dark}>{label}</text>
        </>
      )
      break
    case 'staple':
      shape = (
        <>
          <path d="M14 10c3-3 17-3 20 0l5 8v21a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V18z" fill={body} />
          <path d="M16 9c4 3 12 3 16 0" stroke={dark} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <rect x="15" y="21" width="18" height="14" rx="3" fill={light} />
          <text x="24" y="32" textAnchor="middle" fontSize="9" fontWeight="800" fill={dark}>{label}</text>
        </>
      )
      break
    case 'body':
      shape = (
        <>
          <rect x="20" y="3" width="8" height="5" rx="1.5" fill={dark} />
          <path d="M16 8h16l2 6v26a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V14z" fill={body} />
          <rect x="16" y="20" width="16" height="14" rx="3" fill={light} />
          <text x="24" y="30.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill={dark}>{label}</text>
        </>
      )
      break
    case 'home':
      shape = (
        <>
          <path d="M33 14h4a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-4" stroke={dark} strokeWidth="3" fill="none" />
          <rect x="17" y="3" width="12" height="7" rx="2" fill={dark} />
          <path d="M14 12h20a3 3 0 0 1 3 3v26a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V15a3 3 0 0 1 3-3z" fill={body} transform="translate(0 0)" />
          <rect x="11" y="22" width="26" height="14" fill={light} />
          <text x="24" y="32.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={dark}>{label}</text>
        </>
      )
      break
    case 'snack':
      shape = (
        <>
          <path d="M10 6h28l-1 4 2 2-2 2 1 4v22l-1 4 2 2-2 2H10l2-2-2-2 1-4V18l-1-4 2-2-2-2z" fill={body} />
          <rect x="14" y="19" width="20" height="14" rx="3" fill={light} />
          <text x="24" y="29.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={dark}>{label}</text>
        </>
      )
      break
    default:
      shape = (
        <>
          <path d="M8 14 24 6l16 8v22l-16 8-16-8z" fill={body} />
          <path d="M8 14l16 8 16-8M24 22v22" stroke={dark} strokeWidth="2" fill="none" />
          <rect x="17" y="26" width="14" height="9" rx="2" fill={light} />
        </>
      )
  }
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role="img"
      aria-label={name}
      className={`${ghost ? 'opacity-25 grayscale' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      {shape}
    </svg>
  )
}
