import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'

type Tone = 'success' | 'error' | 'info' | 'warn'
interface T { id: number; tone: Tone; message: string }

const Ctx = createContext<(message: string, tone?: Tone) => void>(() => {})
let seq = 0

const ICON = { success: CheckCircle2, error: XCircle, info: Info, warn: AlertTriangle }
const COLOR = {
  success: 'text-brand-600',
  error: 'text-red-600',
  info: 'text-sky-600',
  warn: 'text-amber-600',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([])
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((x) => x.id !== id)), [])
  const push = useCallback(
    (message: string, tone: Tone = 'success') => {
      const id = ++seq
      setItems((l) => [...l.slice(-3), { id, tone, message }])
      setTimeout(() => dismiss(id), tone === 'error' ? 5000 : 3200)
    },
    [dismiss],
  )
  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 sm:inset-x-auto sm:right-4 sm:top-4 sm:items-end"
        aria-live="polite"
      >
        <AnimatePresence>
          {items.map((t) => {
            const Icon = ICON[t.tone]
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border border-line bg-white p-3 pr-2 shadow-lift"
              >
                <Icon className={`mt-0.5 size-5 shrink-0 ${COLOR[t.tone]}`} />
                <p className="flex-1 text-sm text-ink">{t.message}</p>
                <button onClick={() => dismiss(t.id)} aria-label="Tutup" className="rounded-md p-1 text-ink-mute hover:bg-cream-100">
                  <X className="size-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
