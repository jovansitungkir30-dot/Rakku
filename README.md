# RakKu — Lihat Rak, Pantau Stok, Kelola Warung

Aplikasi kasir & stok warung dengan rak interaktif. React + Vite + TypeScript + Tailwind v4,
Recharts, Framer Motion, React Router. Tanpa backend; data tersimpan di LocalStorage.

    npm install
    npm run dev          # jalankan aplikasi
    node scripts/verify.ts && node scripts/verify2.ts   # uji logika bisnis

Struktur: `src/lib/ops.ts` (seluruh aturan bisnis, pure function), `src/lib/calc.ts` (helper harga/stok/laba),
`src/lib/seed.ts` (data demo konsisten), `src/store` (state terpusat), `src/pages` (6 halaman + pengaturan).

## Maskot "Rara"

Rara, kasir warung bertopi merah, menemani pengguna di seluruh aplikasi. Foto-foto stikernya ada di `public/mascot/` (10 pose) dan dipakai lewat `src/components/Mascot.tsx`:

| Pose | Muncul di |
|---|---|
| Selamat Datang / Semangat / Kerjo Dulu | Beranda, sapaan menyesuaikan kondisi toko |
| Cek Harga | Katalog Produk |
| Pakai Kantong | Pembelian |
| Kerjo Dulu | Rekomendasi Restok, Kedaluwarsa |
| Semangat | Stok Opname |
| Berikutnya | Analitik, dan keranjang kasir yang kosong |
| Beres | Rak Interaktif, dan keadaan "semua aman" |
| Bayar Tunai / Kembaliannya | Konfirmasi pembayaran di kasir |
| Mokaseh | Layar transaksi berhasil |

Di Beranda, colek Rara untuk mendapat tips warung yang lain.
