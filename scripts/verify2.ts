// Pengujian fitur tambahan: node scripts/verify2.ts
import assert from 'node:assert/strict'
import { createDemoState, createEmptyState } from '../src/lib/seed.ts'
import { addProduct, addShelf, applyOpname, checkout, createPurchase, deleteShelf, disposeBatch, placeProduct, updateShelf } from '../src/lib/ops.ts'
import { buildRestock } from '../src/lib/restock.ts'
import { computeHealth } from '../src/lib/health.ts'

let n = 0
const t = (name: string, fn: () => void) => { fn(); n++; console.log('  ok', name) }
const base = { sku: 'T-1', name: 'Tes', categoryId: 'cat-snack', cost: 2000, price: 3000, stock: 10, minStock: 4, unit: 'pcs', active: true }
const demo = createDemoState(new Date())

t('rak: auto-tempat, pindah, tukar, validasi hapus & tingkat', () => {
  let st = createEmptyState()
  let a: any = addProduct(st, { ...base, sku: 'S-1', name: 'A' }); st = a.state
  a = addProduct(st, { ...base, sku: 'S-2', name: 'B' }); st = a.state
  assert.equal(st.shelves.length, 1)
  assert.ok(st.products.every((p) => p.shelfId === st.shelves[0].id))
  const [p1, p2] = st.products
  const r1: any = placeProduct(st, p1.id, st.shelves[0].id, 0, 3); assert.ok(r1.ok)
  assert.equal(r1.state.products[0].shelfPos, 3)
  const sw: any = placeProduct(r1.state, p1.id, st.shelves[0].id, 0, p2.shelfPos!)
  assert.equal(sw.state.products[1].shelfPos, 3) // saling tukar
  assert.equal(placeProduct(st, p1.id, st.shelves[0].id, 5, 0).ok, false)
  const sh2: any = addShelf(st, 'Rak Dua', null, 2); assert.ok(sh2.ok)
  assert.equal(addShelf(sh2.state, 'rak dua', null, 1).ok, false)
  assert.equal(deleteShelf(sh2.state, st.shelves[0].id).ok, false)
  const del: any = deleteShelf(sh2.state, st.shelves[0].id, sh2.data.id); assert.ok(del.ok)
  assert.ok(del.state.products.every((p: any) => p.shelfId === sh2.data.id))
  const up: any = placeProduct(del.state, p1.id, sh2.data.id, 1, 0)
  assert.equal(updateShelf(up.state, sh2.data.id, { levels: 1 }).ok, false) // masih ada produk di tingkat 2
})
t('batch: FEFO, wajib exp bila dilacak, pengeluaran kedaluwarsa', () => {
  let st = createEmptyState()
  let r: any = addProduct(st, { ...base, sku: 'E-1', name: 'Susu', stock: 0, trackExpiry: true }); st = r.state
  const id = st.products[0].id
  assert.equal(createPurchase(st, { supplierName: 'X', date: new Date(), updateCost: true, items: [{ productId: id, qty: 5, unitCost: 2000 }] }).ok, false)
  r = createPurchase(st, { supplierName: 'X', date: new Date(), updateCost: true, items: [{ productId: id, qty: 5, unitCost: 2000, expiryDate: '2030-02-01' }] }); st = r.state
  r = createPurchase(st, { supplierName: 'X', date: new Date(), updateCost: true, items: [{ productId: id, qty: 5, unitCost: 2000, expiryDate: '2029-01-01' }] }); st = r.state
  r = checkout(st, { items: [{ productId: id, qty: 6 }], payment: 'QRIS' }); st = r.state
  const early = st.batches.find((b) => b.expiryDate === '2029-01-01')!
  const late = st.batches.find((b) => b.expiryDate === '2030-02-01')!
  assert.equal(early.qty, 0); assert.equal(late.qty, 4)
  r = disposeBatch(st, late.id, 'rusak'); assert.ok(r.ok); st = r.state
  assert.equal(st.products[0].stock, 0)
  assert.equal(st.movements.at(-1)!.type, 'disposal')
  assert.equal(disposeBatch(st, late.id, '').ok, false)
})
t('opname: butuh alasan, atomik, tercatat di movement', () => {
  let st = createEmptyState()
  let r: any = addProduct(st, { ...base, sku: 'O-1', name: 'O1' }); st = r.state
  r = addProduct(st, { ...base, sku: 'O-2', name: 'O2' }); st = r.state
  const [a, b] = st.products
  assert.equal(applyOpname(st, [{ productId: a.id, physical: 10, reason: '' }]).ok, false)
  assert.equal(applyOpname(st, [{ productId: a.id, physical: 8, reason: '' }, { productId: b.id, physical: 12, reason: 'x' }]).ok, false)
  r = applyOpname(st, [{ productId: a.id, physical: 8, reason: 'rusak' }, { productId: b.id, physical: 12, reason: 'salah hitung' }]); assert.ok(r.ok)
  assert.equal(r.state.products[0].stock, 8); assert.equal(r.state.products[1].stock, 12)
  assert.equal(r.state.movements.filter((m: any) => m.type === 'adjustment' && m.ref === r.data.ref).length, 2)
})
t('barcode unik', () => {
  let st = createEmptyState()
  const r: any = addProduct(st, { ...base, barcode: '8991234567890' }); st = r.state
  assert.equal(addProduct(st, { ...base, sku: 'T-2', barcode: '8991234567890' }).ok, false)
})
t('seed: stok akhir sesuai target', () => {
  const stock = (sku: string) => demo.products.find((p) => p.sku === sku)!.stock
  assert.equal(stock('MKN-003'), 14); assert.equal(stock('MKN-004'), 3); assert.equal(stock('MKN-001'), 85); assert.equal(stock('SMB-004'), 9); assert.equal(stock('MNM-004'), 4)
  assert.equal(demo.purchases.length, 4)
})
t('restock & kesehatan & tata rak pada data demo', () => {
  const recs = buildRestock(demo)
  assert.ok(recs.length > 0 && recs.every((x) => x.qtyMin >= 1 && x.qtyMax >= x.qtyMin))
  assert.equal(recs[0].priority, 'urgent')
  const h = computeHealth(demo); assert.ok(['good', 'attention', 'action'].includes(h.level))
  assert.ok(demo.shelves.length >= 5 && demo.products.every((p) => p.shelfId))
  assert.equal(new Set(demo.products.map((p) => `${p.shelfId}:${p.shelfLevel}:${p.shelfPos}`)).size, demo.products.length)
  for (const p of demo.products) assert.ok(demo.batches.filter((b) => b.productId === p.id).reduce((s, b) => s + b.qty, 0) <= p.stock)
})
console.log(`\n${n} kelompok pengujian fitur tambahan lulus`)
