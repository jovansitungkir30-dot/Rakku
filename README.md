# RakKu — Lihat Rak, Pantau Stok, Kelola Warung

Aplikasi kasir & stok warung dengan rak interaktif. React + Vite + TypeScript + Tailwind v4,
Recharts, Framer Motion, React Router. Tanpa backend; data tersimpan di LocalStorage.

    npm install
    npm run dev          # jalankan aplikasi
    node scripts/verify.ts && node scripts/verify2.ts   # uji logika bisnis

Struktur: `src/lib/ops.ts` (seluruh aturan bisnis, pure function), `src/lib/calc.ts` (helper harga/stok/laba),
`src/lib/seed.ts` (data demo konsisten), `src/store` (state terpusat), `src/pages` (6 halaman + pengaturan).
