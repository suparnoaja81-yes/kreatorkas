# Panduan Deploy Cloud (Supabase + Vercel) — Sinkron Laptop & HP

Dengan mengikuti 4 langkah berikut (bisa dijalankan di *Free Tier* Rp 0/bulan), aplikasi **KreatorKas** dapat diakses bersamaan dari **Laptop** dan **HP (PWA)** dengan data tersinkronisasi *real-time*.

---

## Langkah 1: Buat Database PostgreSQL Gratis di Supabase
1. Buka [supabase.com](https://supabase.com) dan buat proyek baru (pilih region **Singapore / ap-southeast-1** agar cepat dari Indonesia).
2. Masuk ke **Project Settings → Database → Connection String**.
3. Catat dua URL berikut:
   - **Transaction Pooler (Port 6543)** → gunakan untuk `DATABASE_URL` (tambahkan `?pgbouncer=true` di akhir jika belum ada).
   - **Direct Connection (Port 5432)** → gunakan untuk `DIRECT_URL`.

## Langkah 2: Aktifkan Schema PostgreSQL
Salin file `prisma/schema.postgresql.prisma` menimpa `prisma/schema.prisma`:
```powershell
Copy-Item prisma\schema.postgresql.prisma prisma\schema.prisma -Force
```
Lalu dorong struktur tabel ke Supabase (setelah mengisi `DATABASE_URL` & `DIRECT_URL` di `.env`):
```powershell
npx prisma db push
npm run db:seed
```
*(Lewati `npm run db:seed` jika Anda ingin langsung mendaftar akun baru bersih dari Rp 0 di halaman login).*

## Langkah 3: Deploy ke Vercel
1. Push repositori proyek ini ke GitHub (pastikan `.env` dan `prisma/dev.db` tidak ikut ter-push — sudah otomatis diabaikan di `.gitignore`).
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repositori Anda.
3. Di menu **Environment Variables**, masukkan:
   - `DATABASE_URL` = *(Transaction Pooler URL Supabase)*
   - `DIRECT_URL` = *(Direct Connection URL Supabase)*
   - `AUTH_SECRET` = *(string acak minimal 32 karakter, misal hasil `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) *
   - `DEFAULT_USD_IDR_RATE` = `16000`
4. Klik **Deploy**. Dalam ~1–2 menit aplikasi aktif di URL `https://nama-app.vercel.app`.

> **Catatan Lampiran Foto Struk di Vercel**: Di lingkungan serverless Vercel, sistem file lokal bersifat sementara. Untuk menyimpan foto struk secara permanen di cloud, Anda dapat menyambungkan `src/app/api/upload/route.ts` ke **Supabase Storage** atau **Cloudflare R2**.

## Langkah 4: Pasang sebagai Aplikasi (PWA) di HP
- **Android (Chrome)**: Buka URL Vercel Anda → ketuk ikon titik tiga (⋮) → pilih **Install app / Tambahkan ke layar utama**.
- **iPhone (Safari)**: Buka URL Vercel Anda → ketuk tombol **Share** → pilih **Add to Home Screen**.
- Login dengan akun yang sama di **Laptop** dan **HP** — setiap transaksi langsung sinkron otomatis!
