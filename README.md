# KreatorKas — Aplikasi Keuangan Bisnis Kreator & Affiliate (MVP v1.0)

Aplikasi pencatatan & manajemen keuangan bisnis khusus kreator konten multi-platform (**FB Pro MK**, **Fanspage**, rencana **Instagram, TikTok, YouTube**) dan **Shopee Affiliate & TikTok Shop Affiliate** dengan pencairan langsung ke **Rekening Bank Lokal Indonesia (IDR)** serta akses sinkron **Laptop & HP (PWA)**.

> Dokumentasi kebutuhan lengkap tersedia di [PRD.md](./PRD.md).

## Fitur Utama MVP v1.0
- **Dual-Device (Laptop & HP PWA)**: Sidebar lengkap untuk Laptop, *bottom navigation* + tombol `+ Catat Cepat` 1-tangan & unggah foto struk dari kamera HP.
- **Multi-Platform & Akun**: Kelola FB Pro, Fanspage 1..N, Instagram, TikTok, YouTube, status monetisasi (`MK Aktif`, `AdSense Aktif`, `Warning`, `Demonetisasi`), Akun Payout Meta, dan pemetaan **Sub-ID Shopee Affiliate**.
- **Siklus Piutang & Pencairan Bank Lokal**: Progres threshold Meta (\$100), **Split Settlement** (1 transfer bank lokal otomatis dibagi proporsional ke FB Pro & Fanspage), potongan **W-8BEN / PPh 21 Shopee**, biaya wire bank, kurs efektif & selisih kurs, serta **Withdraw TikTok Affiliate**.
- **Affiliate & ROI Produk Sampel**: Katalog produk sampel (Beli Sendiri & **Free Sample TikTok** Rp 0), kalkulasi otomatis BEP/ROI, dan pencatatan jual *preloved* (pemulihan biaya).
- **Buku Kas & Multi-Dompet**: Rekening Bank Lokal, ShopeePay/E-Wallet, transfer antar dompet tanpa *double-counting*, rekonsiliasi saldo m-Banking, pemisahan Modal/Gaji Owner/Prive, serta Kantong Alokasi Profit (*Profit Envelopes* termasuk Dana Darurat Demonetisasi).
- **Operasional, Gear & Laporan Keuangan**: Pengingat langganan SaaS/AI (1-klik bayar), depresiasi gear produksi bulanan, Laporan Laba Rugi (Kas & Akrual), Arus Kas, Neraca Sederhana, Arsip Bukti Potong Pajak, serta **Ekspor Excel (.xlsx)** dan **Backup JSON**.

## Menjalankan Secara Lokal di Laptop
```bash
npm install
npm run db:setup
npm run dev
```
Buka `http://localhost:3000` di browser Anda.

- **Akun Demo Starter**: `owner@kreatorkas.id` / `kreator123`
- **Mulai dari Rp 0**: Klik tab **Buat Bisnis Baru** di halaman login.

## Deploy Online (Sinkron Laptop & HP — Gratis)
Ikuti langkah ringkas di [DEPLOY.md](./DEPLOY.md) untuk mengaktifkan database cloud **Supabase** + hosting **Vercel** dan memasang PWA di HP Android/iOS Anda.
