# RakKu — Lihat Rak, Pantau Stok, Kelola Warung

RakKu adalah aplikasi **kasir dan stok warung**. Barang di warung ditampilkan sebagai **rak interaktif**, jadi stok yang menipis langsung kelihatan.

Aplikasi berjalan sepenuhnya di browser: tanpa server, tanpa akun, tanpa biaya langganan.

## Daftar Isi

- [Fitur](#fitur)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Mulai Cepat](#mulai-cepat)
- [Cara Pakai per Menu](#cara-pakai-per-menu)
- [Pintasan Keyboard](#pintasan-keyboard)
- [Aturan Hitungan](#aturan-hitungan)
- [Data dan Penyimpanan](#data-dan-penyimpanan)
- [Kendala yang Sering Muncul](#kendala-yang-sering-muncul)
- [Untuk Developer](#untuk-developer)
- [Maskot Rara](#maskot-rara)

## Fitur

| Menu | Fungsi |
|---|---|
| **Beranda** | Omzet hari ini, kesehatan toko, peringatan restok, transaksi terakhir |
| **Rak Interaktif** | Melihat dan menata barang di rak |
| **Kasir** | Transaksi, diskon, kembalian, struk, barcode |
| **Katalog Produk** | Tambah, ubah, dan hapus produk |
| **Pembelian** | Mencatat barang masuk dari supplier |
| **Rekomendasi Restok** | Daftar barang yang perlu dibeli beserta jumlahnya |
| **Stok Opname** | Mencocokkan stok aplikasi dengan hitungan fisik |
| **Analitik Produk** | Produk terlaris, paling untung, dan yang tidak laku |
| **Kedaluwarsa** | Memantau tanggal kedaluwarsa per batch |
| **Riwayat & Laporan** | Laporan penjualan, riwayat, ekspor CSV |
| **Pengaturan** | Profil toko, satuan produk, reset data |

## Menjalankan Aplikasi

**Yang dibutuhkan:** [Node.js](https://nodejs.org) versi 22.12 ke atas (atau 20.19 ke atas di seri 20). Untuk menjalankan skrip tes, pakai Node.js versi terbaru (sudah dicoba di versi 24).

```bash
git clone https://github.com/jovansitungkir30-dot/rakku.git
cd rakku
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`). Untuk mematikan, tekan `Ctrl+C` di terminal.

## Mulai Cepat

Saat pertama dibuka, aplikasi sudah berisi **data demo** "Warung Berkah" supaya bisa langsung dicoba.

**Mau coba-coba dulu:**

1. Buka **Kasir**, klik beberapa produk.
2. Isi **Uang diterima**, klik **Bayar**, lalu **Selesaikan Transaksi**.
3. Buka **Rak Interaktif** dan lihat stoknya sudah berkurang.

**Mau dipakai untuk warung sendiri:**

1. Buka **Pengaturan**, isi profil toko, klik **Simpan Profil**.
2. Di halaman yang sama, klik **Hapus Semua Data** untuk membuang data demo. Profil toko tetap tersimpan.
3. Buka **Katalog Produk**, klik **Tambah Produk** untuk memasukkan barang satu per satu.
4. Mulai berjualan di **Kasir**.
5. Setiap ada barang datang, catat di **Pembelian**.

## Cara Pakai per Menu

### Beranda

- Menampilkan omzet, laba kotor, jumlah transaksi, nilai persediaan, dan barang yang perlu restok.
- Kartu **Kesehatan Toko** menjelaskan apakah kondisi toko baik, perlu perhatian, atau perlu tindakan, lengkap dengan alasannya.
- Tombol cepat: Transaksi Baru, Tambah Produk, Catat Pembelian, Lihat Rak.
- Klik salah satu transaksi terakhir untuk melihat struknya.

### Kasir

1. **Pilih barang** dengan salah satu cara:
   - klik kartu produk;
   - cari lewat nama atau SKU;
   - ketik barcode lalu tekan `Enter` (scanner USB yang bertindak sebagai keyboard juga bisa, asal kursor ada di kolom barcode);
   - klik ikon pindai untuk memakai kamera.
2. **Atur jumlah** dengan tombol `−` / `+` atau ketik angkanya. Jumlah tidak bisa melebihi stok.
3. **Beri diskon** (opsional), dalam rupiah (`Rp`) atau persen (`%`).
4. **Pilih cara bayar:** Tunai, QRIS, Transfer, atau Lainnya.
5. Untuk tunai, isi **uang diterima** atau klik tombol saran seperti "Uang pas". Kembalian dihitung otomatis.
6. Klik **Bayar**, periksa, lalu **Selesaikan Transaksi**.
7. Klik **Lihat Struk** untuk mencetak, menyimpan sebagai PDF, mengunduh sebagai teks, atau membagikannya.

> QRIS dan Transfer hanya dicatat sebagai metode bayar. Aplikasi tidak memproses atau memeriksa pembayaran, jadi pastikan sendiri uangnya sudah masuk.

Di layar HP, keranjang dibuka lewat tombol **Lihat Keranjang** di bagian bawah.

### Katalog Produk

Klik **Tambah Produk**, lalu isi:

| Isian | Keterangan |
|---|---|
| Nama, Kategori, Satuan | Wajib. Kategori baru bisa dibuat lewat tombol `+` |
| SKU | Kode produk, terisi otomatis, tidak boleh sama |
| Harga Modal & Harga Jual | Margin dan laba per unit langsung ditampilkan |
| Stok Awal | Jumlah barang saat ini |
| Minimum Stok | Kalau stok sama atau di bawah angka ini, muncul peringatan |
| Barcode | Opsional, 4–32 karakter |
| Foto | Opsional. Tanpa foto, dipakai ilustrasi |
| Lacak kedaluwarsa | Centang untuk barang yang punya tanggal kedaluwarsa |
| Produk aktif | Kalau tidak dicentang, produk tidak muncul di Kasir |

Produk bisa dicari, disaring, diurutkan, diubah, dan dihapus. Menghapus produk tidak menghapus riwayat transaksinya.

### Rak Interaktif

- Klik produk untuk melihat **detail** dan riwayat pergerakan stoknya. Dari sana bisa **Tambah Stok**, **Sesuaikan Stok**, atau **Edit Produk**.
- Cari produk, atau saring per kategori dan "Perlu restok". Produk yang tidak cocok diredupkan.
- Klik **Atur Rak** untuk:
  - membuat rak baru, mengganti nama, atau menghapusnya;
  - menambah atau mengurangi tingkat (maksimal 8 tingkat, 4 produk per tingkat);
  - memindahkan produk dengan cara diseret, atau pakai tombol panah dan **Pindahkan ke…**. Kalau slot tujuan sudah terisi, keduanya bertukar tempat.
- Produk tanpa tempat muncul di **Belum ditempatkan**. Klik **Tata Otomatis** untuk menaruhnya sesuai kategori.

Arti status stok (contoh: minimum stok = 10):

| Status | Kapan | Contoh |
|---|---|---|
| Aman | di atas minimum | 11 ke atas |
| Menipis | sama atau di bawah minimum | 6–10 |
| Kritis | setengah minimum atau kurang | 1–5 |
| Habis | stok kosong | 0 |

### Pembelian

1. Isi **nama supplier** dan tanggal.
2. Pilih produk, lalu isi **jumlah** dan **harga beli** satuan.
3. Untuk produk yang dilacak kedaluwarsanya, isi **tanggal kedaluwarsa**.
4. Klik **Simpan Pembelian**. Stok dan rak langsung bertambah.

Kalau **Perbarui harga modal** dicentang, harga modal dihitung ulang dengan rata-rata tertimbang. Harga jual tidak ikut berubah.

Salah catat? Buka pembelian di **Riwayat Pembelian**, klik **Batalkan Pembelian**. Pembatalan ditolak kalau sisa stok sudah lebih sedikit daripada jumlah yang dibeli. Harga modal tidak dikembalikan otomatis.

### Rekomendasi Restok

- Berisi barang yang diperkirakan akan habis, dengan label **Segera**, **Dalam beberapa hari**, atau **Pantau**.
- Atur **cakupan kebutuhan** (mau stok untuk berapa hari) dan **waktu tunggu supplier**.
- Centang barang, klik **Buat Pembelian**. Daftarnya otomatis terisi di halaman Pembelian.

Ini perhitungan berdasarkan aturan dari penjualan 14 hari terakhir, **bukan AI**.

### Stok Opname

1. Hitung barang di rak, isi kolom **Stok Fisik**.
2. Kalau ada selisih, isi **alasannya** (wajib).
3. Klik **Tinjau & Konfirmasi**, lalu **Terapkan Penyesuaian**.

Stok baru berubah setelah dikonfirmasi. Kalau pindah halaman sebelum konfirmasi, isian hitungan hilang.

### Analitik Produk

Menampilkan produk terlaris, paling menguntungkan, perputaran lambat, stok rendah, dan yang tidak terjual. Bisa dipilih 7 hari, 30 hari, atau semua, dan disaring per kategori.

### Kedaluwarsa

1. Centang **Lacak kedaluwarsa** di form produk.
2. Isi tanggalnya setiap mencatat pembelian. Stok awal yang diisi di form produk tidak punya tanggal, jadi tidak muncul di halaman ini.
3. Pantau batch yang **mendekati** atau sudah **kedaluwarsa**.
4. Klik **Keluarkan** untuk membuangnya dari stok.

Saat ada penjualan, batch yang paling cepat kedaluwarsa dikurangi lebih dulu. Batas "mendekati" (bawaan 14 hari) bisa diubah di **Pengaturan**.

### Riwayat & Laporan

- Lima tab: Laporan Penjualan, Riwayat Penjualan, Riwayat Pembelian, Pergerakan Stok, dan Aktivitas.
- Pilih periode: hari ini, 7 hari, 30 hari, bulan ini, semua, atau tanggal sendiri.
- **Ekspor CSV** untuk dibuka di Excel atau Google Sheets.
- **Membatalkan transaksi:** buka di Riwayat Penjualan, klik **Batalkan**. Stok dikembalikan dan transaksi tidak lagi dihitung di laporan.

### Pengaturan

- Profil toko (nama, pemilik, tagline, alamat, telepon) yang tampil di aplikasi dan struk.
- Daftar satuan produk.
- **Reset Data Demo:** mengganti semua data dengan data contoh.
- **Hapus Semua Data:** mulai dari nol.

> Kedua tombol terakhir **tidak bisa dibatalkan**.

## Pintasan Keyboard

| Tombol | Fungsi | Berlaku di |
|---|---|---|
| `Ctrl+K` / `Cmd+K` | Cari produk atau nomor transaksi | Semua halaman |
| `F2` | Ke kolom cari produk | Kasir |
| `F4` | Ke kolom barcode | Kasir |
| `F9` | Bayar | Kasir |

## Aturan Hitungan

| Hitungan | Rumus |
|---|---|
| Laba kotor | (harga jual − harga modal saat barang dijual) × jumlah − diskon |
| Nilai persediaan | stok × harga modal |
| Harga modal baru | (stok lama × modal lama + jumlah beli × harga beli) ÷ total stok |
| Saran restok | rata-rata terjual per hari × (cakupan + waktu tunggu) − stok sekarang |

Laba kotor belum dikurangi biaya lain seperti listrik, sewa, atau gaji.

Kalau suatu produk belum terjual dalam 14 hari dan stoknya sudah sama atau di bawah minimum, saran restoknya memakai 2 × minimum stok − stok sekarang.

## Data dan Penyimpanan

**Penting dibaca sebelum dipakai sungguhan.**

- Semua data disimpan di **browser** (LocalStorage) pada perangkat yang dipakai.
- Data **tidak tersinkron** antar HP, laptop, atau browser yang berbeda.
- Data bisa **hilang** kalau data situs/browser dibersihkan atau perangkatnya rusak. Mode penyamaran juga menghapusnya saat ditutup.
- **Belum ada fitur backup dan pulihkan.** Ekspor CSV berguna sebagai catatan, tetapi tidak bisa diimpor kembali.
- **Tidak ada login.** Siapa pun yang memegang perangkat bisa membuka dan mengubah data.
- Kapasitas penyimpanan browser terbatas. Terlalu banyak foto produk bisa membuatnya penuh; aplikasi akan menampilkan peringatan.

## Kendala yang Sering Muncul

| Masalah | Solusi |
|---|---|
| Kamera tidak bisa memindai barcode | Tidak semua browser mendukung. Coba Chrome di Android, atau ketik kodenya / pakai scanner USB |
| Izin kamera tidak muncul | Kamera hanya jalan di `localhost` atau alamat `https` |
| Barcode "belum terdaftar" | Isi barcode produk tersebut di Katalog Produk |
| Produk tidak muncul di Kasir | Pastikan **Produk aktif** dicentang |
| Satuan tidak bisa dihapus | Satuan masih dipakai produk |
| Tingkat rak tidak bisa dikurangi | Pindahkan dulu produk di tingkat tersebut |
| Peringatan penyimpanan penuh | Hapus foto produk yang besar |

## Untuk Developer

**Teknologi:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Framer Motion, Lucide Icons.

### Perintah

```bash
npm run dev       # mode pengembangan
npm run build     # cek tipe + build produksi ke folder dist/
npm run preview   # mencoba hasil build
npm run lint      # cek kualitas kode

node scripts/verify.ts        # tes logika bisnis utama
node scripts/verify2.ts       # tes rak, batch, opname, restok
node scripts/seed-times.ts    # tes data demo di berbagai jam
```

### Struktur Folder

```
src/
├── pages/        halaman, satu file per menu
├── components/   komponen (struk, form produk, pemindai, dll)
├── store/        state terpusat dan notifikasi
└── lib/
    ├── ops.ts      seluruh aturan bisnis (pure function)
    ├── calc.ts     hitungan harga, diskon, stok, laba
    ├── restock.ts  rekomendasi restok
    ├── health.ts   kesehatan toko
    ├── report.ts   ringkasan laporan
    ├── seed.ts     data demo
    └── types.ts    tipe data
public/mascot/    foto maskot
scripts/          skrip tes
```

Aturan bisnis baru sebaiknya ditaruh di `src/lib`, bukan di komponen, supaya bisa dites.

### Deploy

Jalankan `npm run build`, lalu unggah folder `dist/` ke hosting statis. Untuk Vercel, `vercel.json` sudah mengatur agar alamat seperti `/kasir` atau `/rak` bisa dibuka langsung. Di hosting lain, arahkan semua rute ke `index.html`.

## Maskot Rara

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
