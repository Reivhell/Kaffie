# Security Specification — Kafiee RBAC Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Semua path yang tidak terdaftar secara eksplisit ditolak (`allow read, write: if false`).
2. **RBAC Berbasis Database + Bootstrapped Admin**:
   - Admin bootstrap: `davidaellwork@gmail.com` dengan `email_verified == true`.
   - Role Kasir & Admin disimpan di `/staff_users/{staffId}` (di mana `staffId` adalah email lowercase yang dinormalisasi `[^a-z0-9] -> _`).
   - Akun `active == false` langsung kehilangan hak akses Kasir/Admin.
3. **Katalog Publik Terbaca, Hanya Admin Mengubah**:
   - `categories` & `menu_items` boleh dibaca (`get`/`list`) oleh pelanggan tanpa login agar menu tampil instan.
   - Operasi `create`/`update`/`delete` pada `categories`, `menu_items`, `staff_users`, dan `meta_settings` dikunci hanya untuk `isAdmin()`.
4. **Isolasi Pesanan (`orders`)**:
   - Pelanggan tanpa login hanya boleh `create` pesanan baru dengan `paymentStatus == 'unpaid'`, `orderStatus == 'pending_payment'`, `subtotal > 0`, dan `createdAt == request.time`.
   - Pelanggan hanya boleh `get` pesanan dengan ID dokumen unik (`KF-XXXX-XXXX`), **tidak boleh `list` semua pesanan** (mencegah kebocoran pesanan pelanggan lain).
   - Hanya `isStaff()` (Kasir aktif atau Admin) yang boleh `list` pesanan dan memperbarui status pembayaran/pesanan.
   - Pesanan yang sudah `completed` atau `cancelled` dikunci dari perubahan lebih lanjut oleh Kasir (hanya Admin yang dapat mengoreksi).
5. **Isolasi PII (`staff_users`)**:
   - Hanya Admin yang dapat `list`, `create`, `update`, atau `delete` dokumen `staff_users`.
   - Staf terverifikasi hanya dapat `get` profil staf miliknya sendiri (`staffId == myEmailKey()`) untuk verifikasi peran setelah login.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Pelanggan membuat `orders` dengan `paymentStatus: "paid"` langsung dari klien.
2. Pelanggan membuat `orders` dengan `orderStatus: "completed"` (state shortcutting).
3. Pelanggan membuat `orders` dengan field bayangan (`isFree: true`).
4. Pelanggan melakukan `list` terhadap seluruh koleksi `orders`.
5. Pelanggan melakukan `update` pada `orders` untuk mengubah `subtotal: 0`.
6. Kasir melakukan `create` atau `delete` pada `menu_items`.
7. Kasir mengubah `staff_users` untuk menaikkan `role: "admin"` (privilege escalation).
8. Staf nonaktif (`active: false`) mencoba `list` `orders`.
9. User dengan email `davidaellwork@gmail.com` tetapi `email_verified: false` mencoba akses Admin (email spoofing).
10. Penulisan dokumen dengan ID berisi karakter terlarang / lebih dari 128 karakter (`isValidId`).
11. Pembuatan `orders` dengan `createdAt` palsu dari klien (bukan `request.time`).
12. Penghapusan `orders` oleh Kasir (hanya Admin yang boleh menghapus jika diperlukan).
