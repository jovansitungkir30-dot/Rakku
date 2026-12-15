import { createDemoState } from '../src/lib/seed.ts'
for (const h of [0, 5, 7, 9, 13, 18, 23]) {
  const s = createDemoState(new Date(2026, 11, 15, h, 30))
  const st = (k: string) => s.products.find((p) => p.sku === k)!.stock
  if (st('MKN-003') !== 14 || st('SMB-003') !== 2 || st('MKN-005') !== 0) throw new Error('target meleset jam ' + h)
}
console.log('seed konsisten di semua jam')
