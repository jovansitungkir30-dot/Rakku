import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppState, Category, CategoryKind, Product, Purchase, Result, Sale, Shelf, StoreSettings } from '../lib/types.ts'
import * as ops from '../lib/ops.ts'
import type { CheckoutInput, OpnameEntry, ProductInput, PurchaseInput } from '../lib/ops.ts'
import { createDemoState, createEmptyState, migrateState } from '../lib/seed.ts'

const KEY = 'rakku:state:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s && Array.isArray(s.products) && Array.isArray(s.categories)) return migrateState(s)
    }
  } catch {
    /* data rusak -> mulai ulang dengan demo */
  }
  return createDemoState()
}

interface StoreApi {
  state: AppState
  saveError: boolean
  addProduct: (i: ProductInput) => Result<Product>
  updateProduct: (id: string, i: ProductInput) => Result<Product>
  deleteProduct: (id: string) => Result
  adjustStock: (id: string, stock: number, note: string) => Result<Product>
  addCategory: (name: string, kind?: CategoryKind) => Result<Category>
  checkout: (i: CheckoutInput) => Result<Sale>
  voidSale: (id: string, reason?: string) => Result<Sale>
  createPurchase: (i: PurchaseInput) => Result<Purchase>
  voidPurchase: (id: string) => Result<Purchase>
  addShelf: (name: string, categoryId: string | null, levels: number) => Result<Shelf>
  updateShelf: (id: string, patch: { name?: string; categoryId?: string | null; levels?: number }) => Result<Shelf>
  deleteShelf: (id: string, moveTo?: string | null) => Result
  placeProduct: (productId: string, shelfId: string | null, level?: number, pos?: number) => Result
  autoLayout: () => void
  applyOpname: (entries: OpnameEntry[]) => Result<{ ref: string; changed: number }>
  disposeBatch: (id: string, reason: string) => Result
  updateSettings: (s: Partial<StoreSettings>) => void
  resetDemo: () => void
  clearAll: () => void
}

const Ctx = createContext<StoreApi | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load)
  const ref = useRef(state)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [state])

  // sinkronisasi antar tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          const s = JSON.parse(e.newValue) as AppState
          ref.current = s
          setState(s)
        } catch {
          /* abaikan */
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const commit = useCallback((s: AppState) => {
    ref.current = s
    setState(s)
  }, [])

  const run = useCallback(
    <T,>(fn: (s: AppState) => Result<T>): Result<T> => {
      const r = fn(ref.current)
      if (r.ok) commit(r.state)
      return r
    },
    [commit],
  )

  const api = useMemo<StoreApi>(
    () => ({
      state,
      saveError,
      addProduct: (i) => run((s) => ops.addProduct(s, i)),
      updateProduct: (id, i) => run((s) => ops.updateProduct(s, id, i)),
      deleteProduct: (id) => run((s) => ops.deleteProduct(s, id)),
      adjustStock: (id, stock, note) => run((s) => ops.adjustStock(s, id, stock, note)),
      addCategory: (name, kind) => run((s) => ops.addCategory(s, name, kind)),
      checkout: (i) => run((s) => ops.checkout(s, i)),
      voidSale: (id, reason) => run((s) => ops.voidSale(s, id, reason)),
      createPurchase: (i) => run((s) => ops.createPurchase(s, i)),
      voidPurchase: (id) => run((s) => ops.voidPurchase(s, id)),
      addShelf: (n, c, l) => run((s) => ops.addShelf(s, n, c, l)),
      updateShelf: (id, patch) => run((s) => ops.updateShelf(s, id, patch)),
      deleteShelf: (id, moveTo) => run((s) => ops.deleteShelf(s, id, moveTo)),
      placeProduct: (id, sh, l, p) => run((s) => ops.placeProduct(s, id, sh, l, p)),
      autoLayout: () => commit(ops.withLog(ops.autoLayout(ref.current), 'shelf', 'Tata otomatis rak dijalankan')),
      applyOpname: (e) => run((s) => ops.applyOpname(s, e)),
      disposeBatch: (id, r) => run((s) => ops.disposeBatch(s, id, r)),
      updateSettings: (patch) => commit({ ...ref.current, settings: { ...ref.current.settings, ...patch } }),
      resetDemo: () => commit(createDemoState()),
      clearAll: () => {
        const e = createEmptyState()
        commit({ ...e, settings: { ...e.settings, name: ref.current.settings.name, tagline: ref.current.settings.tagline, address: ref.current.settings.address, phone: ref.current.settings.phone, owner: ref.current.settings.owner } })
      },
    }),
    [state, saveError, run, commit],
  )

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useStore(): StoreApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore harus di dalam StoreProvider')
  return c
}
