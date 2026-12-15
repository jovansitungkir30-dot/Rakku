export type CategoryKind = 'snack' | 'drink' | 'staple' | 'body' | 'home' | 'box'
export type StockStatus = 'ok' | 'low' | 'critical' | 'out'
export type PaymentMethod = 'Tunai' | 'QRIS' | 'Transfer' | 'Lainnya'
export type MovementType =
  | 'initial'
  | 'in'
  | 'sale'
  | 'adjustment'
  | 'void_sale'
  | 'void_purchase'
  | 'disposal'

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  hue: number
}

export interface Product {
  id: string
  sku: string
  name: string
  categoryId: string
  image?: string
  cost: number
  price: number
  stock: number
  minStock: number
  unit: string
  active: boolean
  createdAt: string
  barcode?: string
  /** lacak tanggal kedaluwarsa per batch */
  trackExpiry?: boolean
  shelfId?: string | null
  shelfLevel?: number
  /** slot 0..3 pada tingkat rak */
  shelfPos?: number
}

export interface SaleItem {
  productId: string
  name: string
  sku: string
  unit: string
  qty: number
  price: number
  /** harga modal historis saat penjualan */
  cost: number
}

export interface Sale {
  id: string
  number: string
  createdAt: string
  items: SaleItem[]
  subtotal: number
  discount: number
  total: number
  payment: PaymentMethod
  cashReceived?: number
  change?: number
  status: 'completed' | 'void'
  voidedAt?: string
  voidReason?: string
  demo?: boolean
}

export interface PurchaseItem {
  productId: string
  name: string
  sku: string
  unit: string
  qty: number
  unitCost: number
  expiryDate?: string
}

export interface Purchase {
  id: string
  number: string
  supplierId: string
  supplierName: string
  date: string
  items: PurchaseItem[]
  total: number
  note?: string
  status: 'completed' | 'void'
  voidedAt?: string
  demo?: boolean
}

export interface StockMovement {
  id: string
  productId: string
  productName: string
  type: MovementType
  change: number
  before: number
  after: number
  createdAt: string
  ref?: string
  note?: string
}

export interface Shelf {
  id: string
  name: string
  categoryId: string | null
  levels: number
  createdAt: string
}

export interface Batch {
  id: string
  productId: string
  productName: string
  /** sisa jumlah pada batch */
  qty: number
  initialQty: number
  expiryDate: string
  receivedAt: string
  ref?: string
  disposedAt?: string
  disposedQty?: number
  disposeReason?: string
}

export interface ActivityLog {
  id: string
  at: string
  kind: string
  message: string
  ref?: string
}

export interface Supplier {
  id: string
  name: string
}

export interface StoreSettings {
  name: string
  tagline: string
  address: string
  phone: string
  owner: string
  isDemo: boolean
  units: string[]
  /** hari kebutuhan yang ingin dicakup saat restok */
  coverDays: number
  /** waktu tunggu supplier (hari) */
  leadDays: number
  expiryWarnDays: number
}

export interface AppState {
  version: number
  settings: StoreSettings
  categories: Category[]
  products: Product[]
  suppliers: Supplier[]
  sales: Sale[]
  purchases: Purchase[]
  movements: StockMovement[]
  shelves: Shelf[]
  batches: Batch[]
  activity: ActivityLog[]
}

export type Result<T = undefined> =
  | { ok: true; state: AppState; data: T }
  | { ok: false; error: string }
