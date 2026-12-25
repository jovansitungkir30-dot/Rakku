# RakKu — Lihat Rak, Pantau Stok, Kelola Warung

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** A

**Tim:** Make Mama Proud

**Perguruan Tinggi:** Politeknik Siber dan Sandi Negara

**Status proyek:** Siap dinilai

## 1. Ringkasan Proyek

Banyak warung masih mencatat penjualan dan stok secara manual, atau tidak mencatatnya sama sekali. Akibatnya barang habis baru ketahuan saat pembeli menanyakan, barang kedaluwarsa terlewat, dan pemilik sulit mengetahui omzet serta laba kotornya.

RakKu adalah aplikasi web kasir dan stok untuk pemilik serta penjaga warung. Barang ditampilkan sebagai rak interaktif sehingga stok yang menipis langsung terlihat. Transaksi, pembelian, rekomendasi restok, stok opname, dan laporan saling terhubung, sehingga pemilik bisa memutuskan apa yang perlu dibeli tanpa menghitung ulang secara manual.

## 2. Kategori Studi Kasus

Pilih **satu** kategori yang sesuai:

- **A. Business & Enterprise Digitalization:** digitalisasi proses bisnis, produk, transaksi, dan persediaan.
- **B. Organizational Management & Governance:** pengajuan layanan, persetujuan, dan pemantauan administrasi organisasi.
- **C. Collaborative Digital Enterprise Platform:** manajemen proyek, kolaborasi, pembagian tugas, dan ringkasan aktivitas.

**Kategori terpilih:** A. Business & Enterprise Digitalization, karena RakKu mendigitalkan proses bisnis warung: pengelolaan produk, transaksi penjualan, pembelian, dan persediaan.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi ke fitur utama | Pemilik, penjaga warung | Menu samping di desktop, bilah bawah di HP, dan tombol cepat di Beranda |
| 2 | Pencarian atau penyaringan data | Pemilik, penjaga warung | Cari produk atau nomor transaksi (`Ctrl+K`), saring per kategori, status stok, dan periode |
| 3 | Beranda | Pemilik | Omzet hari ini, laba kotor, nilai persediaan, kesehatan toko, dan peringatan restok |
| 4 | Kasir | Penjaga warung | Keranjang, diskon rupiah atau persen, Tunai/QRIS/Transfer/Lainnya, kembalian, barcode, dan struk |
| 5 | Katalog Produk | Pemilik | Tambah, ubah, dan hapus produk, lengkap dengan harga modal, harga jual, minimum stok, barcode, dan foto |
| 6 | Rak Interaktif | Pemilik, penjaga warung | Melihat status stok di rak, memindahkan produk, dan menata rak otomatis |
| 7 | Pembelian | Pemilik | Mencatat barang masuk dari supplier. Stok bertambah dan harga modal bisa dirata-rata |
| 8 | Rekomendasi Restok | Pemilik | Saran jumlah beli dari penjualan 14 hari terakhir (berbasis aturan, bukan AI) |
| 9 | Stok Opname | Pemilik, penjaga warung | Mencocokkan stok aplikasi dengan hitungan fisik, selisih wajib diberi alasan |
| 10 | Kedaluwarsa | Pemilik, penjaga warung | Memantau tanggal kedaluwarsa per batch dan mengeluarkan barang dari stok |
| 11 | Analitik Produk | Pemilik | Produk terlaris, paling untung, stok rendah, dan yang tidak terjual |
| 12 | Riwayat & Laporan | Pemilik | Laporan penjualan, riwayat, pembatalan transaksi, dan ekspor CSV |
| 13 | Pengaturan | Pemilik | Profil toko, satuan produk, reset data demo, dan hapus semua data |

Peran di atas menggambarkan pengguna sasaran. Aplikasi tidak memakai login atau pembatasan hak akses.

Status stok di rak (contoh minimum stok = 10):

| Status | Kapan | Contoh |
| --- | --- | --- |
| Aman | di atas minimum | 11 ke atas |
| Menipis | sama atau di bawah minimum | 6–10 |
| Kritis | setengah minimum atau kurang | 1–5 |
| Habis | stok kosong | 0 |

Penjelasan lengkap tiap menu ada di [panduan pengguna](docs/PANDUAN.md).

## 4. Teknologi yang Digunakan

- Teknologi frontend: HTML, CSS, TypeScript, React 19, Vite, Tailwind CSS v4, React Router, Recharts, Framer Motion, Lucide Icons.
- Sumber data: data simulasi (toko demo "Warung Berkah") yang disimpan di LocalStorage browser. Tanpa server dan API.
- Hosting: Vercel.

Struktur folder:

```
src/
├── pages/        halaman, satu file per menu
├── components/   komponen (struk, form produk, pemindai, dll)
├── store/        state terpusat dan notifikasi
└── lib/          aturan bisnis, hitungan, data demo, dan tipe data
public/mascot/    gambar maskot
scripts/          skrip tes
```

Aturan hitungan:

| Hitungan | Rumus |
| --- | --- |
| Laba kotor | (harga jual − harga modal saat barang dijual) × jumlah − diskon |
| Nilai persediaan | stok × harga modal |
| Harga modal baru | (stok lama × modal lama + jumlah beli × harga beli) ÷ total stok |
| Saran restok | rata-rata terjual per hari × (cakupan + waktu tunggu) − stok sekarang |

Catatan penyimpanan: data hanya ada di browser perangkat yang dipakai, tidak tersinkron antarperangkat, bisa hilang bila data browser dibersihkan, dan belum ada fitur backup.

## 5. Alur Pengguna

1. **Melihat kondisi toko:** buka Beranda. Omzet, kesehatan toko, dan barang yang perlu restok tampil.
2. **Menjual barang:** buka Kasir, klik produk, isi uang diterima, klik **Bayar**, lalu **Selesaikan Transaksi**. Struk tersedia, stok dan rak berkurang.
3. **Menambah produk:** buka Katalog Produk, klik **Tambah Produk**, isi data, lalu simpan. Produk muncul di katalog dan Kasir.
4. **Restok:** buka Rekomendasi Restok, centang barang, klik **Buat Pembelian**, lalu **Simpan Pembelian**. Stok bertambah.
5. **Stok opname:** isi **Stok Fisik**, beri alasan bila ada selisih, klik **Tinjau & Konfirmasi**, lalu **Terapkan Penyesuaian**. Stok disesuaikan dan tercatat.
6. **Mengevaluasi:** buka Riwayat & Laporan atau Analitik Produk, pilih periode, lalu ekspor CSV bila perlu.

Pintasan keyboard:

| Tombol | Fungsi | Berlaku di |
| --- | --- | --- |
| `Ctrl+K` / `Cmd+K` | Cari produk atau nomor transaksi | Semua halaman |
| `F2` | Ke kolom cari produk | Kasir |
| `F4` | Ke kolom barcode | Kasir |
| `F9` | Bayar | Kasir |

## 6. Menjalankan Karya

**Cara tercepat:** buka https://rakku-gxub.vercel.app/. Data demo sudah terisi, tanpa login.

**Menjalankan di komputer sendiri.** Memerlukan Node.js 22.12 ke atas (atau 20.19 ke atas di seri 20).

```bash
git clone https://github.com/jovansitungkir30-dot/Rakku.git
cd Rakku
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`).

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Mode pengembangan |
| `npm run build` | Cek tipe dan build produksi ke folder `dist/` |
| `npm run preview` | Mencoba hasil build |
| `npm run lint` | Cek kualitas kode |

Pemindaian barcode lewat kamera tidak didukung semua browser dan hanya jalan di `localhost` atau alamat `https`. Sebagai gantinya, ketik kode atau pakai scanner USB.

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Buka menu utama | Halaman tujuan tampil | Menu Kasir dibuka dari Beranda dan halaman tampil | Lulus |
| Coba fitur utama | Hasil sesuai tugas pengguna | Transaksi tunai berhasil, stok Aqua turun dari 96 ke 95 | Lulus |
| Navigasi papan ketik | Fokus dapat diikuti | Garis fokus terlihat saat `Tab`, `Enter` membuka halaman Kasir | Lulus |
| Tampilan mobile | Antarmuka responsif | Di lebar 390 px, semua halaman menu pas di layar tanpa tergeser ke samping | Lulus |

Pengujian logika bisnis (pakai Node.js 24):

| Perintah | Yang diuji | Hasil |
| --- | --- | --- |
| `node scripts/verify.ts` | Checkout, pembelian, status stok, pembatalan | 10 pengecekan lulus |
| `node scripts/verify2.ts` | Opname, barcode, data demo, restok, tata rak | 6 pengecekan lulus |
| `node scripts/seed-times.ts` | Data demo di berbagai jam | Konsisten |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://rakku-gxub.vercel.app/
- **Repository source code:** https://github.com/jovansitungkir30-dot/Rakku
- **Video demo (maksimal 3 menit):** https://drive.google.com/drive/folders/1BRRooWcqDmWgTkBseyNKQVaLvBVxx9S7
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** Sudah dikumpulkan melalui formulir pengumpulan karya resmi

Pastikan seluruh tautan dapat diakses oleh dewan juri selama penjurian.

## 9. Akun Demonstrasi untuk Juri

Aplikasi tidak memerlukan login, jadi tidak ada akun demonstrasi. Data demo sudah terisi saat pertama dibuka.

## 10. Tim Pengembang

- Jovan Diego Benedictus Situngkir (Ketua)
- Freddy Matius Herdian Hutasoit
- Cavin Agustinus Sitorus
- Johanes Enda Panahatan Simorangkir

## 11. Lisensi dan Atribusi

- React, React Router, Recharts, Framer Motion, Tailwind CSS, dan Vite: lisensi MIT.
- TypeScript: Apache-2.0.
- Ikon Lucide: ISC.
- Font Plus Jakarta Sans: OFL-1.1.
- Gambar maskot Rara (`public/mascot/`): dibuat dengan AI (Google Gemini).
- Lisensi kode karya: [MIT](LICENSE).

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
