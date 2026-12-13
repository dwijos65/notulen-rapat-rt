# Security Specification — Buku Rapat RT

## 1. Data Invariants

1. **Isolasi Kepemilikan Sekretaris (`ownerId`)**: Setiap dokumen di `rt_profiles/{userId}`, `meetings/{meetingId}`, dan `published_reports/{shareId}` terikat secara permanen ke `ownerId == request.auth.uid` dan mewajibkan `request.auth.token.email_verified == true`.
2. **Privasi Draf vs. Tautan Warga**: Koleksi `meetings` bersifat privat; warga tanpa login hanya dapat membaca dokumen tunggal di `published_reports/{shareId}` jika mengetahui `shareId` unik (`allow get`), dan tidak pernah diizinkan melakukan kueri daftar (`allow list` tetap terkunci untuk pemilik).
3. **Integritas Relasional Penerbitan**: Dokumen `published_reports/{shareId}` hanya dapat dibuat jika `sourceMeetingId` benar-benar ada di `meetings` dan dimiliki oleh pengguna yang sama (`ownerId == request.auth.uid`).
4. **Kunci Status Selesai (`completed`)**: Ketika sebuah rapat berstatus `completed`, isi notulen dan laporan 4 bendahara terkunci dari perubahan langsung, kecuali melalui aksi terpisah penyematan `publishedShareId` atau membuka kunci kembali ke `in_progress`.
5. **Batas Ukuran & Kunci Ketat**: Semua ID wajib memenuhi `^[a-zA-Z0-9_\-]+$` (maks 128 karakter), semua string dibatasi panjangnya, seluruh array dibatasi jumlah elemennya (`<= 25` atau `<= 30`), dan field tak dikenal ditolak melalui `keys().hasOnly(...)` serta `affectedKeys().hasOnly(...)`.
6. **Integritas Waktu Server**: `createdAt`, `publishedAt`, dan `updatedAt` wajib bernilai `request.time`, dengan `createdAt`/`publishedAt` bersifat permanen setelah dibuat.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoofing pada Create Meeting**: Mengirim `ownerId: "uid_orang_lain"` oleh user yang login. Harus ditolak (`PERMISSION_DENIED`).
2. **Email Tidak Terverifikasi**: User dengan `email_verified: false` mencoba membuat atau mengubah `rt_profiles`. Harus ditolak.
3. **Ghost / Shadow Field Injection**: Mengirim field tambahan tak dikenal seperti `isAdmin: true` atau `extraFlag: 1` pada `meetings`. Harus ditolak oleh `keys().hasOnly(...)`.
4. **Path ID Poisoning**: Membuat dokumen dengan ID `../../etc/passwd` atau string 1.5KB pada `meetings/{meetingId}`. Harus ditolak oleh `isValidId(meetingId)`.
5. **Orphaned Published Report**: Membuat `published_reports` dengan `sourceMeetingId` yang tidak ada atau milik sekretaris lain. Harus ditolak oleh `exists()` dan `get()`.
6. **Unauthenticated List Scraping**: Klien anonim memanggil `list` pada `/published_reports` atau `/meetings`. Harus ditolak.
7. **Timestamp Forgery**: Mengirim `createdAt` atau `updatedAt` dengan tanggal lampau/masa depan buatan klien bukan `request.time`. Harus ditolak.
8. **Immutable Field Mutation**: Mencoba mengganti `ownerId` atau `createdAt` saat `update` pada `meetings`. Harus ditolak.
9. **Terminal State Bypass**: Mencoba mengubah angka `treasurerReports` pada rapat yang sudah berstatus `completed`. Harus ditolak.
10. **Array Exhaustion (Denial of Wallet)**: Mengirim `agendaItems` dengan 100 elemen atau string 50KB pada `title`. Harus ditolak oleh batas `.size()`.
11. **Missing Treasurer Key / Type Poisoning**: Mengirim `treasurerReports` yang tidak memiliki salah satu dari 4 kunci (`umum`, `sosial`, `retribusi`, `inventaris`) atau mengisi `income` dengan string. Harus ditolak.
12. **PII / Profile Cross-Read**: User B mencoba membaca `rt_profiles/{userA}`. Harus ditolak oleh `userId == request.auth.uid`.
