// Pengujian logika bisnis: node scripts/verify.ts
import assert from 'node:assert/strict'
import { createDemoState, createEmptyState } from '../src/lib/seed.ts'
import { addProduct, adjustStock, checkout, createPurchase, voidPurchase, voidSale } from '../src/lib/ops.ts'
import { calcChange, calcDiscount, calcSubtotal, calcTotal, saleGrossProfit, stockStatus, weightedAvgCost } from '../src/lib/calc.ts'

let n = 0
const t = (name: string, fn: () => void) => { fn(); n++; console.log('  ok', name) }

const demo = createDemoState(new Date())
t('seed: stok akhir sesuai target & kondisi bervariasi', () => {
  const st = demo.products.map((p) => stockStatus(p.stock, p.minStock))
  for (const s of ['ok', 'low', 'critical', 'out'] as const) assert.ok(st.includes(s), 'status ' + s)
  assert.ok(demo.products.length >= 20)
  assert.ok(demo.sales.length > 100)
})
t('seed: movement konsisten dengan stok produk', () => {
  for (const p of demo.products) {
    const mv = demo.movements.filter((m) => m.productId === p.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    let run = 0
    for (const m of mv) { assert.equal(m.before, run); run = m.after; assert.ok(m.after >= 0) }
    assert.equal(run, p.stock, p.name)
  }
})
t('seed: total penjualan = item - diskon', () => {
  for (const s of demo.sales) {
    assert.equal(s.total, s.items.reduce((a, i) => a + i.price * i.qty, 0) - s.discount)
    if (s.payment === 'Tunai') assert.equal(s.change, s.cashReceived! - s.total)
  }
})

t('F: subtotal, diskon, kembalian', () => {
  const sub = calcSubtotal([{ price: 3500, qty: 3 }, { price: 19500, qty: 1 }])
  assert.equal(sub, 30000)
  assert.equal(calcDiscount(sub, { type: 'percent', value: 10 }), 3000)
  assert.equal(calcDiscount(sub, { type: 'nominal', value: 99999 }), 30000)
  assert.equal(calcDiscount(1001, { type: 'percent', value: 15 }), 150)
  assert.equal(calcTotal(sub, 3000), 27000)
  assert.equal(calcChange(27000, 50000), 23000)
})
t('F: harga modal rata-rata tertimbang', () => {
  assert.equal(weightedAvgCost(10, 2000, 20, 2300), 2200)
  assert.equal(weightedAvgCost(0, 2000, 5, 2500), 2500)
})

let s = createEmptyState()
const base = { sku: 'T-1', name: 'Tes', categoryId: 'cat-snack', cost: 2000, price: 3000, stock: 10, minStock: 4, unit: 'pcs', active: true }
let r: any = addProduct(s, base); assert.ok(r.ok); s = r.state
const pid = s.products[0].id

t('A: SKU duplikat & validasi', () => {
  assert.equal(addProduct(s, base).ok, false)
  assert.equal(addProduct(s, { ...base, sku: 'T-2', stock: -1 }).ok, false)
  assert.equal(addProduct(s, { ...base, sku: 'T-2', name: ' ' }).ok, false)
})
t('B: checkout mengurangi stok, tidak boleh melebihi stok', () => {
  assert.equal(checkout(s, { items: [{ productId: pid, qty: 11 }], payment: 'QRIS' }).ok, false)
  assert.equal(checkout(s, { items: [{ productId: pid, qty: 2 }], payment: 'Tunai', cashReceived: 5000 }).ok, false)
  r = checkout(s, { items: [{ productId: pid, qty: 3 }], payment: 'Tunai', cashReceived: 10000, discount: { type: 'nominal', value: 500 } })
  assert.ok(r.ok); s = r.state
  assert.equal(s.products[0].stock, 7)
  assert.equal(r.data.total, 8500); assert.equal(r.data.change, 1500)
  assert.equal(s.movements.filter((m) => m.type === 'sale').length, 1)
})
t('C: pembelian menambah stok & modal rata-rata; laba pakai modal historis', () => {
  const sale1 = s.sales[0]
  r = createPurchase(s, { supplierName: 'Sup A', date: new Date(), updateCost: true, items: [{ productId: pid, qty: 7, unitCost: 3000 }] })
  assert.ok(r.ok); s = r.state
  assert.equal(s.products[0].stock, 14)
  assert.equal(s.products[0].cost, 2500) // (7*2000 + 7*3000)/14
  assert.equal(saleGrossProfit(sale1), (3000 - 2000) * 3 - 500) // tetap modal lama
  assert.equal(s.suppliers.length, 1)
})
t('D: status restock', () => {
  r = adjustStock(s, pid, 4, 'opname'); assert.ok(r.ok); s = r.state
  assert.equal(stockStatus(4, 4), 'low')
  assert.equal(stockStatus(2, 4), 'critical')
  assert.equal(stockStatus(0, 4), 'out')
  assert.equal(adjustStock(s, pid, -1, '').ok, false)
})
t('pembatalan: stok kembali, tanpa ganda', () => {
  const before = s.products[0].stock
  r = voidSale(s, s.sales[0].id, 'salah input'); assert.ok(r.ok); s = r.state
  assert.equal(s.products[0].stock, before + 3)
  assert.equal(voidSale(s, s.sales[0].id).ok, false)
  r = voidPurchase(s, s.purchases[0].id); assert.ok(r.ok); s = r.state
  assert.equal(s.products[0].stock, before + 3 - 7)
  assert.equal(voidPurchase(s, s.purchases[0].id).ok, false)
})
console.log(`\n${n} kelompok pengujian lulus`)
