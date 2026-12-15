import { useEffect, useId, useRef, useState } from 'react'
import { Mascot } from './Mascot.tsx'
import type { Pose } from './Mascot.tsx'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { AlertTriangle, Search, X } from 'lucide-react'
import type { StockStatus } from '../lib/types.ts'

export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

/* ---------- Button ---------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm disabled:bg-brand-300',
  secondary: 'bg-white text-ink border border-line hover:bg-cream-100 disabled:text-ink-mute',
  ghost: 'text-ink-soft hover:bg-cream-100 disabled:text-ink-mute',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 disabled:text-ink-mute',
}
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
}
export function Button({ variant = 'primary', size = 'md', icon, className, children, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
        size === 'sm' && 'px-3 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2.5 text-sm',
        size === 'lg' && 'px-5 py-3.5 text-base',
        VARIANT[variant],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function IconButton({
  tip,
  className,
  children,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { tip: string }) {
  return (
    <button
      {...p}
      data-tip={tip}
      aria-label={tip}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-lg text-ink-soft transition hover:bg-cream-100 hover:text-ink active:scale-95 disabled:opacity-40',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl border border-line bg-white shadow-soft', className)}>{children}</div>
}

/* ---------- Badge ---------- */
const TONES = {
  neutral: 'bg-cream-100 text-ink-soft',
  ok: 'bg-brand-50 text-brand-700',
  low: 'bg-amber-soft text-amber-800',
  critical: 'bg-red-soft text-red-700',
  out: 'bg-red-600 text-white',
  info: 'bg-sky-50 text-sky-700',
}
export function Badge({ tone = 'neutral', children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>{children}</span>
}

export const STATUS_META: Record<StockStatus, { label: string; tone: keyof typeof TONES; dot: string; bar: string }> = {
  ok: { label: 'Stok Aman', tone: 'ok', dot: 'bg-brand-500', bar: 'bg-brand-500' },
  low: { label: 'Stok Menipis', tone: 'low', dot: 'bg-amber-500', bar: 'bg-amber-400' },
  critical: { label: 'Segera Restok', tone: 'critical', dot: 'bg-red-400', bar: 'bg-red-400' },
  out: { label: 'Stok Habis', tone: 'out', dot: 'bg-red-600', bar: 'bg-red-600' },
}
export function StatusBadge({ status }: { status: StockStatus }) {
  const m = STATUS_META[status]
  return (
    <Badge tone={m.tone}>
      <span className={cn('size-1.5 rounded-full', status === 'out' ? 'bg-white' : m.dot)} />
      {m.label}
    </Badge>
  )
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
  footer,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  footer?: ReactNode
}) {
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  const w = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' }[size]
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? id : undefined}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
            className={cn('relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-lift sm:rounded-3xl', w)}
          >
            {title && (
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h2 id={id} className="text-base font-bold">{title}</h2>
                <IconButton tip="Tutup" onClick={onClose}><X className="size-5" /></IconButton>
              </div>
            )}
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Ya, lanjutkan',
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="flex gap-3">
        <div className={cn('grid size-10 shrink-0 place-items-center rounded-full', danger ? 'bg-red-soft text-red-600' : 'bg-brand-50 text-brand-600')}>
          <AlertTriangle className="size-5" />
        </div>
        <div>
          <h3 className="font-bold">{title}</h3>
          <div className="mt-1 text-sm text-ink-soft">{message}</div>
        </div>
      </div>
    </Modal>
  )
}

/* ---------- Form ---------- */
export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 block text-xs font-semibold text-ink-soft">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-ink-mute">{hint}</span> : null}
    </label>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Cari produk…', className, inputRef }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-mute" />
      <input ref={inputRef} className="input pl-9 pr-8" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button onClick={() => onChange('')} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-mute hover:bg-cream-100">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

/** Input angka bulat (rupiah / stok) — menyimpan string agar bisa dikosongkan. */
export function NumberInput({ value, onChange, className, invalid, prefix, ...rest }: { value: number | ''; onChange: (v: number | '') => void; invalid?: boolean; prefix?: string; className?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'prefix'>) {
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-mute">{prefix}</span>}
      <input
        {...rest}
        inputMode="numeric"
        className={cn('input', prefix && 'pl-10', invalid && 'invalid', className)}
        value={value === '' ? '' : String(value)}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\d]/g, '')
          onChange(raw === '' ? '' : Math.min(Number(raw), 999_999_999))
        }}
      />
    </div>
  )
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="scroll-thin flex gap-1 overflow-x-auto rounded-xl bg-cream-100 p-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn('relative whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition', value === t.id ? 'text-brand-700' : 'text-ink-soft hover:text-ink')}
        >
          {value === t.id && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn('whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition', active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink-soft hover:border-brand-300 hover:text-ink')}
    >
      {children}
    </button>
  )
}

/* ---------- Angka beranimasi ---------- */
export function AnimatedNumber({ value, format = (n: number) => String(Math.round(n)), className }: { value: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prev = useRef(value)
  const [flash, setFlash] = useState<'up' | 'down' | null>(null)
  useEffect(() => {
    const from = prev.current
    if (from === value) {
      if (ref.current) ref.current.textContent = format(value)
      return
    }
    setFlash(value > from ? 'up' : 'down')
    const c = animate(from, value, {
      duration: 0.6,
      ease: 'easeOut',
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v) },
    })
    const t = setTimeout(() => setFlash(null), 900)
    prev.current = value
    return () => { c.stop(); clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <span
      ref={ref}
      className={cn('tabular-nums transition-colors duration-500', flash === 'up' && 'text-brand-600', flash === 'down' && 'text-red-600', className)}
    >
      {format(value)}
    </span>
  )
}

/* ---------- Empty state ---------- */
export function EmptyState({ title, text, action, pose }: { title: string; text?: string; action?: ReactNode; pose?: Pose }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {pose ? <Mascot pose={pose} size={210} className="mb-2" /> : <svg viewBox="0 0 160 110" className="mb-4 w-40" aria-hidden>
        <rect x="14" y="10" width="132" height="6" rx="3" fill="#e3d8bf" />
        <rect x="14" y="48" width="132" height="6" rx="3" fill="#e3d8bf" />
        <rect x="14" y="86" width="132" height="6" rx="3" fill="#e3d8bf" />
        <rect x="14" y="10" width="6" height="88" rx="3" fill="#efe8d7" />
        <rect x="140" y="10" width="6" height="88" rx="3" fill="#efe8d7" />
        <rect x="34" y="24" width="18" height="24" rx="4" fill="#d6f2e2" />
        <rect x="58" y="32" width="16" height="16" rx="4" fill="#fff4d6" />
        <rect x="100" y="28" width="20" height="20" rx="4" fill="#d6f2e2" strokeDasharray="3 3" stroke="#7dcfa8" fillOpacity=".4" />
        <rect x="40" y="62" width="20" height="24" rx="4" fill="#fde8e6" />
        <rect x="82" y="68" width="34" height="18" rx="4" fill="#efe8d7" strokeDasharray="3 3" stroke="#e3d8bf" />
      </svg>}
      <h3 className="font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, pose, say }: { title: string; subtitle?: string; actions?: ReactNode; pose?: Pose; say?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        {pose && <Mascot pose={pose} size={120} className="hidden sm:block" />}
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink-soft">{subtitle}</p>}
          {say && <p className="mt-1.5 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">“{say}”</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
