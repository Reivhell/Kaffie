# Kafiee — Handcrafted Coffee Menu

Aplikasi pemesanan kopi dan manajemen kafe berbasis web dalam Bahasa Indonesia dengan integrasi **Firebase Firestore & Authentication**. Mendukung tiga peran pengguna: **Pelanggan**, **Kasir**, dan **Admin**.

## Fitur Utama

### Pelanggan
- Katalog menu responsif (grid 3×4 di desktop) dengan pencarian, filter kategori, filter rasa cepat, dan urutan harga/diskon.
- Label promo dinamis yang mengikuti diskon aktif di database serta tampilan harga normal dicoret.
- Modal kustomisasi produk (ukuran & pilihan susu), drawer keranjang dengan sinkronisasi harga/stok otomatis, dan sticky bar keranjang mini di layar mobile.
- Checkout pemesanan dengan validasi formulir serta pilihan pembayaran **QRIS** dan **Tunai**.
- Pelacakan status pesanan real-time berdasarkan kode pesanan (`KF-XXXXXX`).

### Kasir
- Login staf dengan autentikasi Firebase dan validasi peran aktif.
- Daftar pesanan real-time dengan filter status dan pencarian.
- Modal detail pesanan, pembaruan status transaksi/pesanan, dan cetak struk yang rapi.

### Admin
- Ringkasan performa penjualan harian dan grafik menu terlaris.
- Manajemen **Menu** lengkap (tambah, edit, hapus, toggle ketersediaan, pencarian/filter kategori, pratinjau foto, asal biji, dan urutan tampil).
- Manajemen **Kategori** dengan perlindungan agar kategori yang masih dipakai menu tidak bisa dihapus.
- Manajemen akun **Kasir / Admin** dengan proteksi agar akun Admin yang sedang aktif tidak dapat mengubah perannya sendiri atau menonaktifkan dirinya sendiri.
- Laporan penjualan dengan filter rentang waktu dan ekspor CSV.

## Teknologi

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Firebase Firestore & Firebase Authentication
- Recharts & Lucide Icons

## Menjalankan di Komputer Lokal

1. Pastikan **Node.js 20+** sudah terpasang.
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. Jalankan server development:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

## Skrip Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development di port 3000 |
| `npm run lint` | Pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan unit test helper & kalkulasi harga |
| `npm run build` | Membuat build produksi ke folder `dist/` |
| `npm run preview` | Menjalankan preview lokal dari hasil build produksi |
| `npm run clean` | Menghapus folder `dist/` |

## Konfigurasi Firebase

- Aplikasi ini sudah menyertakan konfigurasi client Firebase di `firebase-applet-config.json` sehingga dapat langsung berjalan setelah di-clone atau di-deploy.
- Aturan keamanan database tersimpan di `firestore.rules`. Seluruh proteksi akses tulis/baca data dijaga oleh aturan keamanan Firestore di sisi server.
- **Penting setelah deploy**: Tambahkan domain produksi Anda ke **Firebase Console → Authentication → Settings → Authorized domains** agar login Kasir dan Admin berjalan tanpa error.

## Panduan Deploy

### Vercel
1. Hubungkan repository GitHub ini ke Vercel.
2. Pengaturan build terdeteksi otomatis:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. File `vercel.json` sudah disertakan untuk rewrite SPA dan caching aset.

### Netlify
1. Hubungkan repository GitHub ini ke Netlify.
2. Gunakan konfigurasi:
   - Build Command: `npm run build`
   - Publish Directory: `dist`
3. File `public/_redirects` sudah disertakan untuk fallback SPA.

### Cloudflare Pages
1. Hubungkan repository GitHub ini ke Cloudflare Pages.
2. Gunakan konfigurasi:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Build Output Directory: `dist`
3. File `public/_redirects` otomatis disalin ke `dist/` saat build.
