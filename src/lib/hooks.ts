import { useMemo } from 'react'
import { useStore } from '../store/StoreContext.tsx'
import { needsRestock, stockStatus } from './calc.ts'
import type { Category, Product } from './types.ts'

/** Turunan data yang dipakai banyak halaman. */
export function useDerived() {
  const { state } = useStore()
  return useMemo(() => {
    const catById = new Map<string, Category>(state.categories.map((c) => [c.id, c]))
    const restock = state.products
      .filter((p) => p.active && needsRestock(p.stock, p.minStock))
      .sort((a, b) => a.stock / Math.max(a.minStock, 1) - b.stock / Math.max(b.minStock, 1))
    const statusOf = (p: Product) => stockStatus(p.stock, p.minStock)
    const completedSales = state.sales.filter((s) => s.status === 'completed')
    return { catById, restock, statusOf, completedSales }
  }, [state])
}
