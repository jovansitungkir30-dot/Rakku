# RakKu — Lihat Rak, Pantau Stok, Kelola Warung

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** A

**Tim:** Make Mama Proud

**Perguruan Tinggi:** Politeknik Siber dan Sandi Negara

**Status proyek:** Dalam pengembangan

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
| 3 | Kasir dan stok otomatis | Penjaga warung | Keranjang, diskon, kembalian, barcode, dan struk. Stok dan rak berkurang otomatis |
| 4 | Rak interaktif dan rekomendasi restok | Pemilik | Menata barang di rak dan menyarankan jumlah restok dari penjualan 14 hari terakhir |

## 4. Teknologi yang Digunakan

- Teknologi frontend: HTML, CSS, TypeScript, React 19, Vite, Tailwind CSS v4, React Router, Recharts, Framer Motion, Lucide Icons.
- Sumber data: Data simulasi (toko demo "Warung Berkah") yang disimpan di LocalStorage browser.
- Hosting: Vercel.

## 5. Alur Pengguna

1. **Melihat kondisi toko:** buka Beranda. Omzet, kesehatan toko, dan barang yang perlu restok tampil.
2. **Menjual barang:** buka Kasir, klik produk, isi uang diterima, klik **Bayar**, lalu **Selesaikan Transaksi**. Struk tersedia, stok dan rak berkurang.
3. **Restok:** buka Rekomendasi Restok, centang barang, klik **Buat Pembelian**, lalu **Simpan Pembelian**. Stok bertambah.

## 6. Menjalankan Karya

Memerlukan Node.js 22.12 ke atas (atau 20.19 ke atas di seri 20).

```bash
git clone https://github.com/jovansitungkir30-dot/rakku.git
cd rakku
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`).

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Buka menu utama | Halaman tujuan tampil | Menu Kasir dibuka dari Beranda dan halaman tampil | Lulus |
| Coba fitur utama | Hasil sesuai tugas pengguna | Transaksi tunai berhasil, stok Aqua turun dari 96 ke 95 | Lulus |
| Navigasi papan ketik | Fokus dapat diikuti | Garis fokus terlihat saat `Tab`, `Enter` membuka halaman Kasir | Lulus |
| Tampilan mobile | Antarmuka responsif | Di lebar 390 px, Beranda, Kasir, dan Analitik masih bisa tergeser ke samping | Belum |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://rakku-gxub.vercel.app/
- **Repository source code:** https://github.com/jovansitungkir30-dot/rakku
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
