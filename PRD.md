# Product Requirements Document (PRD)
## Aplikasi Pencatatan & Manajemen Keuangan Bisnis Kreator Multi-Platform & Affiliate

| Atribut Dokumen | Detail |
| :--- | :--- |
| **Nama Produk (Working Title)** | **KreatorKas** *(Financial OS for Content Creators & Affiliates)* |
| **Versi Dokumen** | `v1.1` *(Disesuaikan: Cloud Web/PWA Laptop & HP, Pencairan Bank Lokal, Fokus Shopee & TikTok Affiliate)* |
| **Tanggal** | 3 Desember 2026 |
| **Status** | Terkonfirmasi — Siap Masuk Desain UI / Implementasi MVP |
| **Target Bisnis** | Bisnis Konten Kreator & Affiliate Marketing (FB Pro MK, Fanspage, Instagram, TikTok, YouTube) |
| **Program Affiliate Utama** | **Shopee Affiliate** & **TikTok Shop Affiliate** *(siap tambah program lain di masa depan)* |
| **Akses Perangkat** | **Laptop (Desktop Browser) & HP (Mobile Browser / PWA Installable)** — Sinkron Cloud Real-Time |
| **Jalur Pencairan Utama** | **Rekening Bank Lokal Indonesia (IDR)** *(Transfer Bank/Wire Meta & AdSense, Pencairan Shopee & Withdraw TikTok Affiliate)* |

---

## Daftar Isi
1. [Ringkasan Eksekutif & Visi Produk](#1-ringkasan-eksekutif--visi-produk)
2. [Latar Belakang & Analisis Masalah](#2-latar-belakang--analisis-masalah)
3. [Target Pengguna & Persona](#3-target-pengguna--persona)
4. [Tujuan Bisnis & Metrik Keberhasilan](#4-tujuan-bisnis--metrik-keberhasilan)
5. [Ruang Lingkup & Roadmap Produk (Phased Rollout)](#5-ruang-lingkup--roadmap-produk-phased-rollout)
6. [Model Bisnis & Arsitektur Domain](#6-model-bisnis--arsitektur-domain)
7. [Kebutuhan Fungsional (Functional Requirements)](#7-kebutuhan-fungsional-functional-requirements)
8. [User Stories & Alur Pengguna Utama (User Flows)](#8-user-stories--alur-pengguna-utama-user-flows)
9. [Arsitektur Informasi & Spesifikasi UI/UX (Laptop & HP)](#9-arsitektur-informasi--spesifikasi-uiux-laptop--hp)
10. [Rancangan Skema Data & Integritas Akuntansi](#10-rancangan-skema-data--integritas-akuntansi)
11. [Kebutuhan Non-Fungsional (Non-Functional Requirements)](#11-kebutuhan-non-functional-requirements)
12. [Kasus Tepi (Edge Cases) & Mitigasi Risiko](#12-kasus-tepi-edge-cases--mitigasi-risiko)
13. [Arsitektur Cloud & Rekomendasi Tech Stack](#13-arsitektur-cloud--rekomendasi-tech-stack)
14. [Prioritas Fitur (MoSCoW) & Rencana Pengembangan](#14-prioritas-fitur-moscow--rencana-pengembangan)
15. [Ringkasan Keputusan Terkonfirmasi](#15-ringkasan-keputusan-terkonfirmasi)

---

## 1. Ringkasan Eksekutif & Visi Produk

**KreatorKas** adalah aplikasi pencatatan dan manajemen keuangan bisnis berbasis **Web & PWA (dapat diakses sinkron dari Laptop dan HP)** yang dirancang khusus untuk **kreator konten dan pemasar afiliasi (*affiliate marketer*) multi-platform** di Indonesia.

Bisnis dimulai dari monetisasi **Facebook Mode Profesional (FB Pro)** yang sudah terbuka fitur **Monetisasi Konten (MK)** dan **Fanspage Facebook**, dikombinasikan dengan pendapatan konten produk affiliate dari **Shopee Affiliate** dan **TikTok Shop Affiliate**, serta siap menampung ekspansi ke **Instagram, TikTok, dan YouTube**. Seluruh jalur pencairan dana utama dirancang untuk masuk langsung ke **Rekening Bank Lokal Indonesia (IDR)**.

### Visi Produk
Menjadi pusat kendali keuangan (*single source of truth*) yang cepat dipakai dari HP di sela produksi konten dan lengkap dianalisis di Laptop saat evaluasi bulanan — mampu menghitung **laba bersih sesungguhnya per platform, per akun, per program affiliate (Shopee vs TikTok), dan per produk sampel**, setelah memperhitungkan potongan pajak (US W-8BEN & PPh 21), biaya wire/provisi bank lokal, selisih kurs USD–IDR, biaya iklan (*ads*), penyusutan gear, dan pemisahan uang bisnis vs pribadi.

---

## 2. Latar Belakang & Analisis Masalah

Aplikasi pencatatan keuangan umum tidak cocok untuk bisnis kreator FB Pro MK + Shopee & TikTok Affiliate karena karakteristik operasional berikut:

| # | Masalah Nyata di Bisnis Kreator & Affiliate | Dampak jika Tidak Ditangani |
| :-: | :--- | :--- |
| 1 | **Kesenjangan Estimasi vs Kas Riil di Bank Lokal (Accrual vs Cash)** — Pendapatan FB Pro MK & Fanspage butuh threshold transfer bank (**\$100**) dan cair bulan berikutnya; Shopee Affiliate menunggu validasi pesanan & jadwal cair berkala; TikTok Affiliate menunggu masa retur 7–14 hari sebelum masuk saldo *withdrawable*. | Kreator merasa untung besar melihat angka dashboard platform, padahal saldo bank lokal tipis atau lupa memantau saldo *pending*/*on-hold*. |
| 2 | **Potongan Tersembunyi Pencairan USD ke Bank Lokal** — Payout Meta (FB Pro & Fanspage) & YouTube berbasis **USD**, terkena pajak potong AS (W-8BEN 10% atau 30%), biaya terima transfer luar negeri (*incoming wire/provisi bank lokal*), serta kurs beli bank yang berbeda dari kurs tengah. | Nominal IDR yang masuk mutasi bank lokal tidak pernah sama dengan angka USD di dashboard Meta; biaya bank & selisih kurs hilang tak tercatat. |
| 3 | **Alur Berbeda antara Shopee Affiliate vs TikTok Affiliate** — Shopee menggunakan **Sub-ID** (hingga 5 tag), cair terjadwal ke Bank Lokal (atau via ShopeePay untuk nominal kecil) dengan potongan PPh 21; sedangkan TikTok Shop punya saldo komisi terkumpul yang ditarik manual (*withdraw*) ke Bank Lokal plus banyak **Sampel Gratis (Free Sample)** dari seller. | Pencatatan komisi tercampur, tidak tahu perbandingan kontribusi riil Shopee vs TikTok Affiliate, serta rawan selisih saat retur pesanan. |
| 4 | **Profitabilitas Multi-Channel & Pooled Payout Meta Tidak Terpisah** — FB Pro dan beberapa Fanspage sering masuk ke 1 mutasi transfer bank lokal yang sama dari Meta, lalu ke depan bertambah IG, TikTok, dan YouTube. | Sulit mengetahui akun/fanspage/platform mana yang benar-benar paling cuan dan mana yang hanya menyedot biaya. |
| 5 | **Biaya Produk Sampel Affiliate Tidak Terukur ROI-nya** — Pembelian barang untuk konten review tidak tertaut ke komisi Shopee/TikTok yang dihasilkan produk tersebut. | Modal kas tergerus untuk membeli sampel barang yang tidak balik modal (*BEP*). |
| 6 | **Bocor Halus dari Ads & Langganan SaaS/AI** — Biaya Meta Ads (*boost*), TikTok Promote/GMV Max, CapCut Pro, Canva, dan tools AI tersebar di beberapa rekening/e-wallet/kartu. | Margin profit terlihat besar di atas kertas padahal tipis atau merugi setelah biaya iklan dan langganan. |
| 7 | **Tercampurnya Uang Bisnis, Gear, Pribadi & Kesiapan Risiko** — Pembelian HP/lighting/mic dicampur ke biaya harian, uang bisnis langsung dipakai pribadi, dan tidak ada dana darurat jika akun terkena pembatasan monetisasi/demonetisasi. | Laporan keuangan terdistorsi dan arus kas rentan goyah saat algoritma turun atau payout ditahan. |

---

## 3. Target Pengguna & Persona

### Persona 1: Founder / Solo Creator (Pengguna Utama — Fase 1)
- **Profil**: Pemilik akun FB Pro (MK aktif) & Fanspage yang menjalankan konten organik dan affiliate **Shopee & TikTok**, dengan rencana ekspansi ke IG, TikTok, dan YouTube.
- **Pola Penggunaan Perangkat**:
  - **Di HP (PWA)**: Input cepat saat belanja sampel, cek saldo kas bank lokal, foto struk, catat estimasi harian/mingguan, dan cek notifikasi jadwal cair.
  - **Di Laptop (Web Browser)**: Impor laporan CSV Shopee & TikTok Affiliate, rekonsiliasi pencairan bank lokal, analisis grafik Laba Rugi per platform, dan tutup buku bulanan.

### Persona 2: Admin Keuangan / Admin Affiliate (Fase 2 — Saat Tim Berkembang)
- **Profil**: Staf yang membantu impor CSV Shopee/TikTok Affiliate, rekap nota belanja sampel, dan penagihan *endorsement*.
- **Kebutuhan Utama**: Akses input massal & kelola data operasional tanpa bisa melihat saldo tabungan pribadi/dana darurat pemilik (*role-based access*).

### Persona 3: Partner / Editor / Host Live (Fase 3 — Opsional)
- **Profil**: Editor video atau *host live* affiliate dengan skema gaji tetap, bayaran per konten, atau bagi hasil (*revenue share*) per akun/fanspage.
- **Kebutuhan Utama**: Transparansi perhitungan fee/komisi bagi hasil per periode.

---

## 4. Tujuan Bisnis & Metrik Keberhasilan

### Tujuan Produk
1. **Sinkronisasi Seamless Laptop & HP**: Transaksi yang dicatat dari HP langsung tampil *real-time* di Laptop dan sebaliknya tanpa kirim file manual.
2. **Rekonsiliasi 100% Akurat ke Bank Lokal**: Setiap transfer masuk dari Meta (FB Pro & Fanspage), Shopee Affiliate, TikTok Affiliate, dan YouTube AdSense cocok sampai rupiah terakhir dengan mutasi bank lokal.
3. **Visibilitas Profit per Platform & per Program Affiliate**: Membandingkan performa FB Pro, Fanspage, IG, TikTok, YouTube, serta **Shopee Affiliate vs TikTok Affiliate** dan **ROI per Produk Sampel** secara instan.
4. **Disiplin Arus Kas, Pajak & Dana Darurat**: Memisahkan kas operasional, cadangan pajak, dana darurat (antisipasi demonetisasi/banned), modal sampel/ads, dan gaji pemilik.

### Metrik Keberhasilan (Success Metrics)
- **Kecepatan Input di HP (*Time-to-Log*)**: Pencatatan transaksi manual rata-rata **< 15 detik**.
- **Akurasi Rekonsiliasi Bank Lokal**: Selisih antara saldo aplikasi dan saldo riil rekening bank/e-wallet **= Rp 0** setiap tutup buku bulanan.
- **Keterlacakan Piutang**: **100%** saldo tertunda (*pending*) dari Meta, Shopee Affiliate, TikTok Affiliate, dan AdSense tercatat status dan estimasi tanggal cairnya.
- **Efisiensi Evaluasi Bulanan**: Laporan Laba Rugi, Arus Kas, dan ROI Produk Sampel otomatis tersaji *real-time* (waktu tutup buku < 5 menit).

---

## 5. Ruang Lingkup & Roadmap Produk (Phased Rollout)

| Fase | Target | Fitur Inti yang Disertakan |
| :--- | :--- | :--- |
| **Fase 1: MVP (v1.0)**<br>*Fondasi FB Pro MK, Fanspage, Shopee & TikTok Affiliate (Laptop + HP)* | Langsung dipakai harian secara *online* sinkron Laptop & HP | • Web App Responsif + **PWA Installable** (Cloud Sync Laptop & HP)<br>• Manajemen Multi-Platform & Multi-Akun (FB Pro, Fanspage 1..N, IG, TikTok, YouTube)<br>• Manajemen Akun **Shopee Affiliate** (dengan Sub-ID) & **TikTok Shop Affiliate** (dengan Saldo Withdrawable)<br>• Manajemen **Meta Payout Account** (mendukung pencairan gabungan/terpisah ke **Bank Lokal**)<br>• Multi-Dompet Lokal (Rekening Bank Lokal, ShopeePay/E-Wallet, Kas Tunai, Kartu Ads) & Transfer Internal<br>• Siklus Piutang Payout hingga Pencairan Bank Lokal (USD→IDR, Pajak W-8BEN/PPh 21, Biaya Wire/Admin, Selisih Kurs)<br>• Pelacak Biaya Sampel Produk (Beli & Free Sample) vs Komisi Shopee/TikTok (Sample ROI & BEP)<br>• Pencatatan Pengeluaran Operasional, Biaya Ads, Langganan SaaS, Modal & Prive<br>• Dashboard Utama, Kalender Payout, Laporan Laba Rugi (Akrual & Kas), Arus Kas & Ekspor Excel/PDF |
| **Fase 2: Growth (v1.5)**<br>*Otomatisasi CSV & Ekspansi Multi-Platform* | Efisiensi saat volume pesanan Shopee/TikTok & jumlah akun bertambah | • **Impor CSV Resmi** untuk **Shopee Affiliate** (auto-map Sub-ID & SKU) dan **TikTok Shop Affiliate** (auto-map Produk & Status Settlement)<br>• Impor Riwayat Payout Meta & Mutasi Bank Lokal<br>• Manajemen Aset Tetap / Gear Produksi (HP, Mic, Lighting) + Penyusutan Bulanan<br>• Alokasi Profit Otomatis (*Profit Envelopes*: Pajak, Dana Darurat, Reinvestasi, Gaji Owner)<br>• Modul Brand Deal / Endorsement (Invoice, Termin DP/Pelunasan, Fee Agensi)<br>• Analitik Lanjutan (ROAS Meta/TikTok Ads, Perbandingan Profit per Platform/Akun, Cash Runway) & Pengingat Tagihan SaaS |
| **Fase 3: Scale (v2.0)**<br>*Tim, Pajak Mendalam & AI* | Siap berkembang menjadi Studio Konten / Tim Affiliate | • Multi-User & RBAC (Owner, Admin Keuangan, Partner/Editor)<br>• Payroll & Perhitungan Bagi Hasil (*Revenue Share* per Fanspage/Akun)<br>• Scan Struk Belanja & Screenshot Dashboard Meta/Shopee/TikTok via OCR/AI langsung dari kamera HP<br>• Modul Arsip Pajak Lengkap (Rekap Bukti Potong 1042-S & PPh 21/23, Estimator PPh UMKM/NPPN)<br>• Neraca Lengkap (*Balance Sheet*) & Laporan Siap Konsultan Pajak |

---

## 6. Model Bisnis & Arsitektur Domain

Sistem memodelkan aliran uang dari seluruh channel dan program affiliate hingga masuk ke **Rekening Bank Lokal** dan terdistribusi ke pengeluaran bisnis.

```mermaid
flowchart TD
    BIZ["Bisnis / Workspace"] --> CH["Channel & Aset Media"]
    BIZ --> AFF["Program Affiliate Utama"]
    BIZ --> WAL["Dompet & Rekening Bank Lokal"]
    BIZ --> INV["Inventaris Sampel & Aset Gear"]

    CH --> FBPRO["FB Pro (MK Aktif)"]
    CH --> FP["Fanspage 1..N (MK)"]
    CH --> IG["Instagram 1..N"]
    CH --> TT["TikTok 1..N"]
    CH --> YT["YouTube 1..N"]

    AFF --> SHOPEE["Shopee Affiliate (Sub-ID 1..5)"]
    AFF --> TTSHOP["TikTok Shop Affiliate (Withdrawable)"]
    AFF --> OTHERAFF["Program Lain (Opsional)"]

    FBPRO -.->|"MK (USD)"| META_PA["Akun Payout Meta (Threshold $100)"]
    FP -.->|"MK (USD)"| META_PA
    META_PA -->|"Transfer Bank Lokal (-W8BEN -Wire Fee ±Kurs)"| BANK["Rekening Bank Lokal (IDR)"]

    YT -.->|"AdSense (IDR/USD)"| BANK
    SHOPEE -->|"Cair Berkala (-PPh 21)"| BANK
    SHOPEE -.->|"Nominal Kecil"| SPAY["ShopeePay"]
    SPAY -->|"Transfer Internal"| BANK
    TTSHOP -->|"Withdraw Manual (-Fee)"| BANK

    BANK -->|"Sampel, Ads, SaaS, OPEX, Gear, Prive"| EXP["Buku Besar Transaksi (Ledger)"]
```

### Klasifikasi Sumber Pendapatan (Revenue Streams)
1. **Platform Content Monetization (Cair ke Bank Lokal)**:
   - **Facebook**: FB Pro MK (*Content Monetization*), Fanspage MK, Stars, Subscriptions.
   - **YouTube**: AdSense Long-Form, YouTube Shorts Revenue, Membership, Super Thanks.
   - **TikTok**: Creator Rewards, LIVE Gifts, Video Gifts.
   - **Instagram**: Bonuses, Gifts, Subscriptions.
2. **Affiliate Commissions — Fokus Utama**:
   - **Shopee Affiliate**: Komisi Penjual (Xtra), Komisi Shopee, Bonus Shopee Video/Live (mendukung pemetaan **Sub-ID** lintas FB Pro, Fanspage, IG, TikTok, YouTube).
   - **TikTok Shop / Tokopedia Affiliate**: Komisi Produk (Video Pendek, Showcase, LIVE), Bonus GMV/Campaign, serta pencatatan **Sampel Gratis (Free Sample)**.
   - *Ekstensi*: YouTube Shopping Affiliate, Lazada Affiliate, dll.
3. **Direct Monetization & Pemulihan Biaya**:
   - Endorsement / Paid Promote / UGC.
   - Penjualan Barang Sampel Bekas Review (*Preloved Sample Recovery*).

---

## 7. Kebutuhan Fungsional (Functional Requirements)

### Modul 1: Manajemen Multi-Platform, Akun & Payout Account (`FR-01`)
- **`FR-01.1` Pendaftaran Channel/Akun**: Tambah, ubah, dan arsipkan akun di berbagai platform (`Facebook Pro`, `Facebook Fanspage`, `Instagram`, `TikTok`, `YouTube`, `Lainnya`).
- **`FR-01.2` Atribut Akun**: Menyimpan nama akun, URL/handle, niche konten, status monetisasi (`Belum Monet`, `MK Aktif`, `AdSense Aktif`, `Pembatasan/Warning`, `Demonetisasi/Nonaktif`), dan catatan pengelola.
- **`FR-01.3` Manajemen Akun Pembayaran (`Payout Account`)**:
  - Khusus Meta (FB Pro & Fanspage) dan AdSense: pengguna dapat membuat entitas **Akun Payout** (misal *Meta Payout Utama — BCA Bisnis*) dengan pengaturan mata uang asal (`USD`), batas minimum pencairan bank lokal (default **\$100**, bisa diubah), skema potongan pajak AS (`W-8BEN 10%`, `Non-Treaty 30%`, atau `0%`), dan rekening bank lokal tujuan.
  - Mendukung **1 Akun Payout Gabungan** (FB Pro + beberapa Fanspage menggabungkan saldo menuju 1 threshold \$100 dan 1 mutasi bank lokal) maupun **Akun Payout Terpisah** per channel.
- **`FR-01.4` Akun Affiliate (Shopee & TikTok) & Pemetaan Sub-ID**:
  - **Shopee Affiliate**: Mendaftarkan akun Shopee Affiliate, pengaturan status NPWP/estimasi potongan PPh 21, rekening bank lokal tujuan + dompet ShopeePay cadangan, serta tabel pemetaan **Sub-ID** (`fbpro`, `fp_dapur`, `ig_story`, `yt_short`, dll.) ke Channel sumbernya (plus opsi *Shared/Cross-Platform* jika tanpa Sub-ID).
  - **TikTok Shop Affiliate**: Mendaftarkan akun TikTok Creator Affiliate (terhubung ke akun TikTok terkait), melacak **Saldo Menunggu Validasi (Pending Settlement)** dan **Saldo Siap Tarik (Withdrawable Balance)** sebelum di-withdraw ke Bank Lokal.

### Modul 2: Siklus Pendapatan & Pencairan ke Bank Lokal (`FR-02`)
- **`FR-02.1` Pipeline Status Piutang Payout**:
  1. `ESTIMATED` — Estimasi berjalan (penghasilan MK tengah bulan, atau pesanan Shopee/TikTok belum selesai).
  2. `PENDING_THRESHOLD` — Final periode bulanan, tetapi saldo Meta/AdSense belum mencapai threshold pencairan bank lokal (misal baru \$68 dari \$100).
  3. `READY_TO_WITHDRAW` — Khusus **TikTok Shop Affiliate** (pesanan sudah melewati masa retur, dana masuk saldo komisi dan siap ditarik manual ke bank lokal kapan saja).
  4. `SCHEDULED` — Dijadwalkan cair otomatis oleh platform (Meta tgl 21–26, Shopee jadwal cair berkala, YouTube tgl 21–26).
  5. `ON_HOLD` — Ditahan platform (verifikasi rekening/pajak/tinjauan pelanggaran).
  6. `PAID` — Sudah masuk mutasi Rekening Bank Lokal (atau ShopeePay).
  7. `VOID / FORFEITED` — Dibatalkan (retur pesanan affiliate atau saldo hangus akibat demonetisasi/banned).
- **`FR-02.2` Form Pencairan Bank Lokal (Local Bank Settlement) — Meta / USD**:
  - Dirancang praktis sesuai mutasi rekening bank Indonesia:
    - Pilih satu atau beberapa piutang channel yang cair bersamaan dalam 1 transfer bank (mendukung **Split Settlement**: 1 transfer masuk Bank BCA Rp 2.150.000 otomatis dipecah proporsional ke FB Pro & Fanspage berdasarkan porsi Gross USD masing-masing!).
    - Input **Gross USD** (terisi otomatis dari piutang), **Potongan Pajak AS (USD)** (otomatis terhitung dari preset W-8BEN, dapat diedit), **Biaya Wire/Provisi Bank Lokal** (opsional dalam USD atau IDR), dan **Net IDR Masuk Rekening Bank Lokal** (angka persis sesuai mutasi m-Banking).
    - Sistem otomatis menghitung **Kurs Efektif Bank** dan **Selisih Kurs (*FX Gain/Loss*)** terhadap estimasi awal, lalu menambah saldo `Wallet: Bank Lokal` tanpa *double-counting*.
- **`FR-02.3` Pencairan Khusus Shopee Affiliate & TikTok Shop Affiliate**:
  - **Shopee Affiliate**: Mendukung pencairan langsung ke **Bank Lokal** (mencatat Gross Komisi, Potongan PPh 21, Biaya Admin bila ada, dan Net Masuk Bank) atau masuk ke **Wallet ShopeePay** terlebih dahulu untuk nominal kecil, lalu ditransfer ke Bank Lokal via *Transfer Internal*.
  - **TikTok Shop Affiliate**: Mendukung aksi **Tarik Saldo (*Withdraw to Local Bank*)** secara parsial maupun penuh dari saldo `READY_TO_WITHDRAW`, mencatat biaya admin penarikan bila ada, dan langsung menambah saldo Bank Lokal.
- **`FR-02.4` Progres Batas Pencairan (*Threshold Tracker*)**: Menampilkan indikator visual saldo terkumpul per Payout Account Meta/AdSense (contoh: *"Meta Payout Utama [FB Pro + 2 FP]: \$84 / \$100 — 84% menuju cair bank lokal"*).
- **`FR-02.5` Penyesuaian Retur / Clawback**: Mendukung koreksi negatif komisi apabila pesanan Shopee/TikTok dibatalkan atau diretur setelah estimasi dicatat.

### Modul 3: Pelacak Shopee & TikTok Affiliate + ROI Produk Sampel (`FR-03`)
- **`FR-03.1` Katalog Produk Sampel (Beli Sendiri & Free Sample)**:
  - Menampung produk sampel dari **Shopee** maupun **TikTok Shop**, dengan dua tipe perolehan:
    - `Beli Sendiri (Paid Sample)`: Terhubung langsung ke transaksi pengeluaran (Harga Beli + Ongkir).
    - `Sampel Gratis (Free Sample)`: Umum di TikTok Shop Affiliate — biaya beli `Rp 0` (hanya mencatat ongkir jika ada), tetap melacak komisi & status barang fisik.
  - Atribut: Nama Produk, Marketplace (`Shopee`/`TikTok Shop`), Link Produk, Item ID/SKU, Niche, Akun/Platform Target Konten, Tanggal Terima/Beli.
- **`FR-03.2` Tautan Komisi Shopee & TikTok ke Produk**:
  - Komisi affiliate (baik input ringkas per produk/minggu maupun impor CSV) ditautkan ke `sample_product` untuk memantau performa produk tersebut lintas platform.
- **`FR-03.3` Kalkulasi ROI & BEP Produk Sampel**:
  - Rumus otomatis per produk (untuk sampel berbayar):
    $$\text{Net Profit Produk} = (\text{Komisi Valid Shopee + TikTok} + \text{Hasil Jual Preloved}) - (\text{Biaya Sampel} + \text{Biaya Ads Khusus Produk})$$
    $$\text{ROI Produk (\%)} = \frac{\text{Net Profit Produk}}{\text{Biaya Sampel} + \text{Biaya Ads Khusus Produk}} \times 100\%$$
  - Untuk *Free Sample* dengan biaya Rp 0, menampilkan badge `Free Sample — Pure Profit` (menghindari *error* pembagian nol).
  - Status otomatis: `Belum BEP`, `Sudah BEP (Profit)`, `Boncos / Evaluasi`, atau `Free Sample`.
- **`FR-03.4` Status Fisik Barang Sampel**:
  - `Aktif Syuting`, `Tersimpan di Stok`, `Terjual Preloved` (memicu kas masuk *Pemulihan Biaya Sampel* ke Bank Lokal/E-Wallet), `Dipakai Pribadi` (ditandai *Prive Non-Tunai*), `Rusak/Diberikan`.

### Modul 4: Pencatatan Pengeluaran, Biaya Ads & Langganan Rutin (`FR-04`)
- **`FR-04.1` Kategori Pengeluaran Khusus Kreator (Siap Pakai + Custom)**:
  - **Biaya Langsung Konten (COGS)**: Pembelian Produk Sampel, Biaya Iklan/Boost (*Meta Ads/Boost FB Pro & Fanspage, TikTok Promote/Spark Ads/GMV Max, IG Boost, Shopee Ads*), Properti Syuting, Talent/VO/Freelance.
  - **Biaya Operasional (OPEX)**: Langganan Software & AI (*CapCut Pro, Canva, Tools AI, Musik Bebas Royalti, Scheduler*), Internet/Wi-Fi/Kuota/Nomor HP Akun, Listrik & Ruang Kerja, Konsumsi/Transportasi Syuting, Gaji/Fee Tim, Biaya Admin & Provisi Bank Lokal, Pajak Dibayar.
  - **Belanja Modal (CAPEX)**: Peralatan Produksi (HP, Mic, Lighting, Tripod, Laptop/PC).
  - **Non-Operasional**: Setoran Modal, Gaji Pemilik, Prive/Keperluan Pribadi, Cicilan/Utang.
- **`FR-04.2` Pelacakan Iklan (Ads Spend & ROAS)**:
  - Mencatat Platform Iklan (`Meta Ads`, `TikTok Ads / GMV Max`, `IG Boost`, `Shopee Ads`), Channel/Akun yang diiklankan, Tujuan (`Boost MK`, `Traffic Shopee Affiliate`, `TikTok Affiliate Sales`, `Growth`), dan Produk Sampel terkait.
  - Menghitung otomatis **ROAS** dan **MER (*Marketing Efficiency Ratio*)** serta **Net Profit setelah Ads**.
- **`FR-04.3` Manajemen Langganan Rutin (*Recurring Subscriptions*)**:
  - Mencatat biaya langganan bulanan/tahunan (termasuk tagihan dalam USD yang terdebit kartu debit/kredit bank lokal dalam IDR), tanggal jatuh tempo, dan pengingat H-3.
- **`FR-04.4` Lampiran Bukti Transaksi via Kamera HP / Upload Laptop**:
  - Mendukung foto langsung dari kamera HP (struk belanja/resi sampel) atau unggah screenshot mutasi m-Banking / bukti potong pajak PDF dari Laptop, terkompresi otomatis sebelum disimpan di cloud.

### Modul 5: Multi-Dompet Lokal, Transfer Internal, Modal & Prive (`FR-05`)
- **`FR-05.1` Multi-Dompet Fokus Perbankan & E-Wallet Indonesia**:
  - **Rekening Bank Lokal (Utama)**: misal *Bank BCA Bisnis (Penerima Payout)*, *Bank Mandiri / SeaBank / Jago (Operasional & Ads)*, *Rekening Tabungan Pajak & Dana Darurat*.
  - **E-Wallet Lokal**: `ShopeePay` (penting untuk pencairan nominal kecil Shopee Affiliate & belanja sampel), `GoPay`, `DANA`, `OVO`.
  - **Kas Tunai** dan **Kartu Kredit / PayLater** (tercatat sebagai dompet liabilitas/utang jangka pendek).
  - *(Opsional)* Dompet Valas/Internasional (USD) tetap tersedia bila suatu saat dibutuhkan, tetapi tidak mengganggu alur utama Bank Lokal.
- **`FR-05.2` Transfer Antar Dompet (*Internal Transfer*)**:
  - Contoh umum: `ShopeePay → Bank BCA`, `Bank BCA (Payout) → Bank Jago (Operasional/Ads)`, atau `Bank BCA → Rekening Dana Darurat`.
  - Mencatat biaya transfer (misal BI-FAST Rp 2.500 / gratis) sebagai biaya admin terpisah, **tanpa** menggandakan angka pemasukan/pengeluaran di Laba Rugi.
- **`FR-05.3` Pemisahan Uang Bisnis & Pribadi**:
  - Transaksi khusus `Setoran Modal`, `Gaji Pemilik`, dan `Prive (Pengambilan Pribadi)` dipisahkan dari biaya operasional agar profit bisnis selalu objektif.
- **`FR-05.4` Rekonsiliasi Saldo Mutasi Bank**:
  - Fitur pencocokan cepat antara saldo sistem dengan saldo riil m-Banking/ShopeePay disertai pencatatan penyesuaian (*Balance Adjustment*) beralasan bila diperlukan.

### Modul 6: Manajemen Aset Produksi / Gear (CAPEX) & Penyusutan (`FR-06`)
- **`FR-06.1` Daftar Aset Produksi**: Mencatat peralatan konten (HP ngonten, mic wireless, lighting, tripod, laptop editing) beserta harga beli, tanggal beli, umur ekonomis (misal 24–48 bulan), nilai residu, dan garansi.
- **`FR-06.2` Depresiasi Bulanan Otomatis (Garis Lurus)**:
  $$\text{Penyusutan Bulanan} = \frac{\text{Harga Perolehan} - \text{Nilai Residu}}{\text{Umur Ekonomis (Bulan)}}$$
  - Pembelian gear dicatat sebagai arus kas keluar investasi pada Arus Kas, dan dibebankan bertahap per bulan pada Laba Rugi (Akrual).

### Modul 7: Input Harian Cepat (HP) & Impor CSV (Laptop) (`FR-07`)
- **`FR-07.1` Quick-Add Mobile (< 15 Detik)**:
  - Preset 1-ketuk di HP: *Beli Sampel Shopee/TikTok*, *Catat Estimasi MK FB Pro/Fanspage*, *Cairkan Payout ke Bank Lokal*, *Catat Komisi Affiliate*, *Top-Up Ads*.
- **`FR-07.2` Impor CSV Terstruktur — Prioritas Shopee & TikTok Affiliate (Fase 2, Optimasi Laptop)**:
  - **Parser CSV Shopee Affiliate**: Membaca laporan konversi/validasi Shopee, memetakan `Order ID` (anti-duplikat), `Sub_id1..5` (auto-atribusi ke FB Pro / Fanspage / IG / TikTok / YT), Nama/ID Produk (auto-link ke Produk Sampel), serta status (`Tertunda`/`Selesai`/`Dibatalkan`).
  - **Parser CSV TikTok Shop Affiliate**: Membaca laporan pesanan affiliate TikTok Creator Center, memetakan `Order ID`, Produk, Estimasi vs Komisi Terselesaikan (*Settled*), dan status retur/batal.
  - **Template CSV Universal**: Untuk impor riwayat payout Meta atau mutasi bank lokal.
- **`FR-07.3` OCR Struk & Screenshot Payout via Kamera HP (Fase 3)**: Ekstraksi nominal dan tanggal otomatis dari foto struk atau screenshot dashboard Meta/Shopee/TikTok dengan review sebelum simpan.

### Modul 8: Pajak, Bukti Potong & Alokasi Profit (`FR-08`)
- **`FR-08.1` Arsip Bukti Potong Pajak (*Withholding Tax Vault*)**:
  - Menyimpan rekap potongan pajak di sumber:
    - **US Withholding Tax (Meta & YouTube)** — Form W-8BEN (10% / 30%) & arsip Form 1042-S.
    - **PPh Pasal 21 Shopee Affiliate**, potongan pajak TikTok Affiliate (bila ada), dan bukti potong PPh 21/23 dari Brand Endorsement.
- **`FR-08.2` Estimator Cadangan Pajak Indonesia**:
  - Pilihan kalkulasi pencadangan kas pajak bulanan: **PPh Final UMKM 0,5%** dari omzet bruto atau **Persentase Custom / Estimasi NPPN PPh OP** *(dengan disclaimer bahwa ini alat bantu pencadangan kas, bukan nasihat konsultan pajak resmi)*.
- **`FR-08.3` Alokasi Profit (*Profit Envelopes*)**:
  - Membagi laba bersih cair bulanan di Bank Lokal ke kantong alokasi virtual (contoh bawaan yang bisa diubah):
    - `35%` Reinvestasi (Sampel Produk, Ads, Upgrade Gear)
    - `30%` Gaji Pemilik
    - `25%` Dana Darurat Bisnis (Mitigasi Risiko Demonetisasi / Banned)
    - `10%` Cadangan Pajak Tahunan

### Modul 9: Dashboard Analitik & Laporan Keuangan (`FR-09`)
- **`FR-09.1` Dashboard Ringkasan Eksekutif (Responsif HP & Laptop)**:
  - **Total Saldo Kas Riil** (rincian per Bank Lokal & E-Wallet).
  - **Total Saldo Tertunda / Piutang Payout**: dipecah per sumber (*Meta MK*, *Shopee Affiliate Pending*, *TikTok Affiliate Pending & Siap Tarik*, *AdSense/Endorse*).
  - **Laba Bersih Bulan Ini** (toggle *Basis Kas* vs *Basis Akrual*).
  - **Safe-to-Spend** (Saldo Kas Riil − Cadangan Pajak − Tagihan SaaS Jatuh Tempo − Dana Darurat).
  - **Cash Runway** (ketahanan bulan operasional jika pendapatan berhenti).
  - **Kalender Payout 30 Hari ke Depan** (jadwal perkiraan dana masuk ke Bank Lokal).
- **`FR-09.2` Analitik Performa Multi-Platform & Affiliate**:
  - Grafik **Pendapatan, Biaya & Net Profit per Platform** (FB Pro vs Fanspage vs IG vs TikTok vs YouTube).
  - Perbandingan langsung **Shopee Affiliate vs TikTok Shop Affiliate** (Total Komisi, Rasio Batal/Retur, Jumlah Produk Profitable).
  - Peringkat **Top Produk Sampel (ROI Tertinggi)** & **Daftar Produk Belum BEP**.
  - Panel **ROAS & Efisiensi Iklan** (Meta Ads vs TikTok Ads).
- **`FR-09.3` Laporan Keuangan Standar & Ekspor**:
  1. **Laporan Laba Rugi (*Profit & Loss*)** — filter periode, platform, akun, atau program affiliate; mode Basis Kas & Akrual.
  2. **Laporan Arus Kas (*Cash Flow*)** — Operasional, Investasi (Gear), Pendanaan (Modal/Prive).
  3. **Neraca Sederhana (*Balance Sheet*)** — Aset (Bank Lokal + E-Wallet + Piutang Payout + Nilai Buku Gear) vs Liabilitas (Kartu Kredit/PayLater + Cadangan Pajak) vs Ekuitas.
  4. **Laporan Rekap Bukti Potong & Estimasi Pajak Tahunan**.
  - Ekspor instan ke **Excel (.xlsx)**, **CSV**, dan **PDF siap cetak**.

### Modul 10: Manajemen Brand Deal / Endorsement & Tim (Fase 2–3) (`FR-10`)
- **`FR-10.1` Pelacak Campaign Endorsement / Paid Promote**: Brand/Agensi, *deliverables* lintas platform, nilai kontrak, fee agensi, termin pembayaran (`DP` & `Pelunasan`), dan status tagihan.
- **`FR-10.2` Multi-User & Hak Akses (RBAC — Fase 3)**: Peran `Owner`, `Finance Admin`, dan `Partner/Editor`.
- **`FR-10.3` Payroll & Bagi Hasil (*Revenue Share* — Fase 3)**: Gaji tetap, tarif per konten, atau persentase bagi hasil dari *Net Profit* akun/fanspage tertentu.

---

## 8. User Stories & Alur Pengguna Utama (User Flows)

### Daftar User Stories Kunci

| ID | Sebagai... | Saya ingin... | Sehingga... |
| :--- | :--- | :--- | :--- |
| `US-01` | Founder | Mengakses dan mencatat keuangan dari HP saat di luar rumah maupun dari Laptop saat evaluasi di meja kerja | Data keuangan selalu terbarui *real-time* tanpa perlu menunda pencatatan. |
| `US-02` | Founder | Mencatat estimasi MK FB Pro & Fanspage dalam USD lalu merekonsiliasi saat dana masuk ke Bank Lokal dalam IDR | Saya tahu pasti potongan pajak AS (W-8BEN), biaya wire bank lokal, kurs aktual, serta porsi profit masing-masing akun. |
| `US-03` | Founder | Mencatat dan membandingkan komisi **Shopee Affiliate** (berikut Sub-ID) dan **TikTok Shop Affiliate** (berikut saldo siap tarik) | Saya tahu program affiliate dan platform konten mana yang paling menghasilkan. |
| `US-04` | Founder | Menautkan pembelian sampel berbayar maupun *Free Sample* TikTok dengan komisi produk tersebut | Saya tahu produk mana yang sudah BEP dan layak dibuatkan konten lanjutan atau di-boost ads. |
| `US-05` | Founder | Mencatat pengeluaran Meta Ads / TikTok Ads tertaut ke akun atau produk tertentu | Saya bisa langsung melihat ROAS dan profit bersih setelah biaya iklan. |
| `US-06` | Founder | Memisahkan transfer antar dompet (`ShopeePay → Bank Lokal`) dan pengambilan pribadi (`Prive`) dari pengeluaran bisnis | Saldo bank cocok 100% dan laporan laba rugi bisnis tetap murni. |
| `US-07` | Founder | Menandai payout sebagai `ON_HOLD` atau `VOID` jika ada retur massal atau akun terkena pembatasan monetisasi | Proyeksi arus kas bank lokal tetap realistis dan aman. |

### Alur 1: Pencairan Meta (FB Pro MK + Fanspage MK) ke Bank Lokal (USD → IDR)

```mermaid
sequenceDiagram
    actor U as Founder (HP / Laptop)
    participant App as KreatorKas (Cloud)
    participant PA as Akun Payout Meta
    participant B as Rekening Bank Lokal (IDR)

    U->>App: Catat Estimasi MK Maret — FB Pro ($85) & Fanspage A ($45)
    App->>PA: Akumulasi Total $130 (≥ Threshold Bank Lokal $100)
    Note over App,PA: Masuk Laba Rugi Akrual Maret (Kurs Acuan Rp 16.000 = Est. Rp 2.080.000)

    U->>App: Awal April — Status diubah ke SCHEDULED (Est. cair 22 April)
    U->>App: 22 April — Mutasi Bank BCA masuk Rp 1.720.000 (Tax W-8BEN 10% = $13, Biaya Wire Rp 150.000)
    App->>PA: Tandai PAID & Split Proporsional (FB Pro 65,4% | Fanspage A 34,6%)
    App->>App: Hitung Kurs Efektif Bank & Selisih Kurs (FX Gain/Loss) otomatis
    App->>B: Tambah Saldo Bank BCA +Rp 1.720.000
    App->>App: Arsipkan Bukti Potong US Tax ($13) & Biaya Bank (Rp 150.000)
```

### Alur 2: Siklus Shopee Affiliate & TikTok Shop Affiliate hingga Cair ke Bank Lokal

```mermaid
flowchart TD
    subgraph SHP ["Alur Shopee Affiliate"]
        S1["Pesanan Masuk / Estimasi\n(Tag Sub-ID: FB Pro / FP / IG / YT)"] --> S2["Pesanan Selesai & Validasi\n(Potong Retur/Batal)"]
        S2 --> S3{"Jalur Pencairan?"}
        S3 -->|"Nominal Besar"| S4["Cair Otomatis ke Bank Lokal\n(Catat Potongan PPh 21)"]
        S3 -->|"Nominal Kecil"| S5["Masuk Wallet ShopeePay"]
        S5 -->|"Transfer Internal"| S4
    end

    subgraph TT ["Alur TikTok Shop Affiliate"]
        T1["Pesanan Masuk / Estimasi\n(Taut Produk Sampel / Free Sample)"] --> T2["Masa Tunggu Settlement\n(7-14 Hari Pasca Terima)"]
        T2 --> T3["Masuk Saldo Siap Tarik\n(READY_TO_WITHDRAW)"]
        T3 -->|"Withdraw Manual"| T4["Cair ke Bank Lokal\n(Catat Fee Penarikan bila ada)"]
    end

    S4 --> BANK["Saldo Rekening Bank Lokal\n(Buku Besar Kas Riil)"]
    T4 --> BANK
```

### Alur 3: Siklus Produk Sampel Affiliate & Evaluasi ROI

```mermaid
flowchart LR
    A["Perolehan Sampel\n(Beli Sendiri / Free Sample TikTok)"] --> B["Produksi Konten\n(FB Pro / FP / IG / TT / YT)"]
    B --> C["Catat Komisi Affiliate\n(Shopee & TikTok Shop)"]
    C --> D["Sistem Hitung ROI\n& Status BEP Produk"]
    D --> E{"Tindak Lanjut\nBarang Fisik?"}
    E -->|"Jual Preloved"| F["Kas Masuk Bank/E-Wallet\n(Pemulihan Biaya Sampel)"]
    E -->|"Dipakai Pribadi"| G["Tandai Prive Non-Tunai"]
    E -->|"Simpan / Konten Ulang"| H["Tetap di Inventaris Sampel"]
```

---

## 9. Arsitektur Informasi & Spesifikasi UI/UX (Laptop & HP)

### Strategi Desain Dual-Device (Laptop + HP)
1. **Pengalaman HP (Mobile-First PWA)**:
   - Dapat di-install ke layar utama Android/iOS (*Add to Home Screen*) tanpa lewat Play Store/App Store, dengan tampilan layar penuh layaknya aplikasi native.
   - **Bottom Navigation Bar** 5 tab inti: `Dashboard`, `Transaksi`, tombol tengah besar `+ Catat`, `Payout`, dan `Menu Lainnya`.
   - Input angka besar yang ramah ibu jari (*numpad-friendly*), tombol **Foto Struk Langsung dari Kamera HP**, dan daftar *ringkas berbasis kartu (card layout)*.
2. **Pengalaman Laptop (Desktop Power Mode)**:
   - **Collapsible Left Sidebar** lengkap untuk akses cepat ke seluruh 9 modul.
   - Tampilan tabel lebar (*data-dense tables*) dengan multi-filter, *inline sorting*, grafik interaktif berdampingan, panel **Impor CSV Shopee & TikTok Affiliate (Drag & Drop)**, dan cetak laporan bulanan PDF/Excel.
3. **Bahasa Manusia, Akuntansi di Balik Layar**:
   - UI menggunakan istilah praktis (*Uang Masuk*, *Uang Keluar*, *Pindah Saldo*, *Saldo Mengendap*, *Cairkan ke Bank*, *Beli Sampel*), sementara jurnal & konsistensi saldo dijaga otomatis oleh sistem.
4. **Kode Warna Konsisten**:
   - **Hijau**: Kas Masuk Bank Lokal / Profit / BEP Tercapai.
   - **Kuning/Amber**: Saldo *Pending* / Mendekati Threshold \$100 / Siap Tarik TikTok.
   - **Merah**: Pengeluaran / Boncos / Payout *On Hold* atau *Void*.
   - **Biru**: Transfer Antar Dompet / Aset Gear / Alokasi Dana Darurat & Pajak.

### Peta Navigasi (Sitemap)

| Menu Utama | Konten Halaman | Fokus Perangkat |
| :--- | :--- | :--- |
| **1. Dashboard** | Saldo Bank Lokal & E-Wallet, Saldo Pending (Meta, Shopee, TikTok), Laba Bersih (Kas/Akrual), Safe-to-Spend, Cash Runway, Kalender Payout, Grafik Profit per Platform | HP & Laptop |
| **2. Transaksi** | Buku kas harian, filter (Platform, Akun, Bank/Dompet, Kategori, Tanggal), Tombol `+ Catat Cepat`, Lampiran Struk | HP (Catat) & Laptop (Filter/Rekap) |
| **3. Payout & Piutang** | Progres Threshold Meta (\$100), Piutang Shopee Affiliate, Saldo *Withdrawable* TikTok Affiliate, Invoice Endorse, Tombol *Cairkan ke Bank Lokal* | HP & Laptop |
| **4. Affiliate & Sampel** | Katalog Produk Sampel (Beli & Free Sample), ROI & Status BEP, Perbandingan Shopee vs TikTok Affiliate, Pemetaan Sub-ID, Impor CSV | HP (Cek/Tambah) & Laptop (Impor CSV/Analisis) |
| **5. Platform & Akun** | Daftar FB Pro, Fanspage 1..N, IG, TikTok, YouTube, Status Monetisasi, Akun Payout Meta, P&L Ringkas per Akun | Laptop & HP |
| **6. Dompet & Alokasi** | Saldo Rekening Bank Lokal, ShopeePay/E-Wallet, Kartu Ads, Transfer Internal, Rekonsiliasi Mutasi, Kantong Alokasi Profit (*Envelopes*) | HP & Laptop |
| **7. Operasional & Aset** | Daftar Langganan SaaS/AI + Pengingat, Pelacak Biaya Ads & ROAS (Meta/TikTok Ads), Daftar Gear Produksi & Penyusutan | Laptop & HP |
| **8. Laporan & Pajak** | Laba Rugi (Kas & Akrual), Arus Kas, Neraca Sederhana, Rekap Bukti Potong (W-8BEN 1042-S & PPh 21 Shopee), Ekspor Excel/PDF | Utama Laptop (bisa lihat di HP) |
| **9. Pengaturan** | Profil Bisnis, Kurs Acuan USD/IDR, Kategori Kustom, Manajemen Tim & RBAC (Fase 3), Backup & Restore | Laptop & HP |

---

## 10. Rancangan Skema Data & Integritas Akuntansi

### Aturan Integritas Finansial (Wajib)
1. **Presisi Numerik Mutlak**: Seluruh nominal uang menggunakan `NUMERIC(18, 2)` (dilarang menggunakan `FLOAT`/`DOUBLE`) dan nilai tukar menggunakan `NUMERIC(18, 6)`.
2. **Rekam Kurs Historis**: Setiap transaksi/pencairan menyimpan `original_amount`, `original_currency` (`IDR`/`USD`), `exchange_rate`, dan `base_amount_idr` agar angka laporan bulan lalu tetap terkunci meski kurs berubah.
3. **Pencegahan Double-Counting**:
   - Piutang di `platform_payouts` masuk **Laba Rugi Basis Akrual** pada periode perolehan (`earning_period`).
   - Saat cair ke Bank Lokal, transaksi kas masuk di `transactions` berelasi dengan `payout_settlements` sehingga tercatat pada **Arus Kas & Laba Rugi Basis Kas** tanpa dihitung ganda di Basis Akrual.
4. **Dukungan Pooled Payout (Split Settlement)**: 1 mutasi masuk Bank Lokal dari Meta dapat melunasi beberapa `platform_payouts` (misal FB Pro + Fanspage 1 + Fanspage 2) secara proporsional sekaligus.
5. **Audit Trail & Soft Delete**: Penghapusan transaksi tervalidasi menggunakan mekanisme *void/reversal* atau *soft delete* dengan log waktu & pengguna.

### Entity Relationship Diagram (ERD Inti)

```mermaid
erDiagram
    WORKSPACES ||--o{ CHANNELS : owns
    WORKSPACES ||--o{ PAYOUT_ACCOUNTS : configures
    WORKSPACES ||--o{ AFFILIATE_ACCOUNTS : owns
    WORKSPACES ||--o{ WALLETS : owns
    WORKSPACES ||--o{ CATEGORIES : defines
    WORKSPACES ||--o{ SAMPLE_PRODUCTS : tracks
    WORKSPACES ||--o{ FIXED_ASSETS : owns
    WORKSPACES ||--o{ SUBSCRIPTIONS : manages

    WALLETS ||--o{ PAYOUT_ACCOUNTS : destination_bank
    PAYOUT_ACCOUNTS ||--o{ CHANNELS : collects_for
    CHANNELS ||--o{ SUB_ID_MAPPINGS : maps_from
    AFFILIATE_ACCOUNTS ||--o{ SUB_ID_MAPPINGS : defines

    CHANNELS ||--o{ PLATFORM_PAYOUTS : earns
    PAYOUT_ACCOUNTS ||--o{ PLATFORM_PAYOUTS : groups
    AFFILIATE_ACCOUNTS ||--o{ PLATFORM_PAYOUTS : earns
    SAMPLE_PRODUCTS ||--o{ AFFILIATE_COMMISSIONS : generates
    PLATFORM_PAYOUTS ||--o{ AFFILIATE_COMMISSIONS : aggregates

    PAYOUT_SETTLEMENTS ||--o{ PLATFORM_PAYOUTS : settles_many
    PAYOUT_SETTLEMENTS ||--|| TRANSACTIONS : creates_bank_credit
    PAYOUT_SETTLEMENTS ||--o{ TAX_WITHHOLDINGS : records_tax

    WALLETS ||--o{ TRANSACTIONS : records
    CATEGORIES ||--o{ TRANSACTIONS : classifies
    CHANNELS ||--o{ TRANSACTIONS : attributes
    SAMPLE_PRODUCTS ||--o{ TRANSACTIONS : links_cost_or_recovery
```

### Tabel Database Utama

| Tabel | Fungsi Utama | Kolom Kunci |
| :--- | :--- | :--- |
| `channels` | Akun FB Pro, Fanspage 1..N, IG, TikTok, YouTube | `id`, `platform_type`, `name`, `handle`, `niche`, `monetization_status`, `payout_account_id`, `is_active` |
| `payout_accounts` | Konfigurasi Akun Payout Meta / AdSense (Pooled atau Terpisah) menuju Bank Lokal | `id`, `provider` (`META`/`ADSENSE`), `name`, `currency` (`USD`/`IDR`), `min_threshold`, `default_tax_rate_percent`, `destination_wallet_id` |
| `affiliate_accounts` | Akun **Shopee Affiliate** & **TikTok Shop Affiliate** | `id`, `network_type` (`SHOPEE`/`TIKTOK_SHOP`/`OTHER`), `account_name`, `has_npwp`, `default_tax_rate_percent`, `primary_bank_wallet_id`, `fallback_ewallet_id`, `withdrawable_balance_idr` |
| `sub_id_mappings` | Pemetaan Sub-ID Shopee Affiliate ke Channel sumber | `id`, `affiliate_account_id`, `sub_id_code`, `channel_id` |
| `wallets` | Rekening Bank Lokal (utama), ShopeePay/E-Wallet, Kas, Kartu Ads | `id`, `name`, `bank_name`, `account_number_last4`, `wallet_type`, `currency`, `initial_balance`, `current_balance`, `is_liability` |
| `platform_payouts` | Piutang pendapatan per periode & per sumber (MK, AdSense, Shopee, TikTok, Endorse) | `id`, `source_type`, `payout_account_id`, `channel_id`, `affiliate_account_id`, `earning_period_start`, `earning_period_end`, `gross_amount`, `currency`, `estimated_fx_rate`, `status`, `expected_payout_date`, `settlement_id` |
| `payout_settlements` | Rekam pencairan aktual ke Bank Lokal (mendukung 1 mutasi bank untuk banyak payout) | `id`, `wallet_id`, `settled_at`, `total_gross_original`, `currency`, `tax_withheld_original`, `bank_wire_fee_idr`, `net_received_idr`, `effective_fx_rate`, `fx_gain_loss_idr`, `bank_reference_no`, `transaction_id` |
| `sample_products` | Katalog produk sampel Shopee & TikTok (Beli & Free Sample) | `id`, `name`, `marketplace` (`SHOPEE`/`TIKTOK_SHOP`), `acquisition_type` (`PURCHASED`/`FREE_SAMPLE`), `product_url`, `sku_ref`, `purchase_cost_idr`, `shipping_cost_idr`, `status`, `target_channel_id`, `acquired_at` |
| `affiliate_commissions` | Detail komisi per pesanan/produk (Shopee & TikTok) | `id`, `affiliate_account_id`, `channel_id`, `sample_product_id`, `external_order_id`, `sub_id`, `estimated_commission_idr`, `validated_commission_idr`, `status`, `payout_id`, `order_date` |
| `transactions` | Buku besar seluruh arus kas riil di Bank Lokal/E-Wallet & penyesuaian | `id`, `wallet_id`, `transfer_pair_id`, `type` (`INCOME`/`EXPENSE`/`TRANSFER`/`CAPITAL`/`DRAW`), `category_id`, `channel_id`, `sample_product_id`, `settlement_id`, `original_amount`, `original_currency`, `exchange_rate`, `base_amount_idr`, `transaction_date`, `notes`, `attachment_url`, `is_void` |
| `ad_campaigns` | Metadata biaya Meta Ads & TikTok Ads untuk hitung ROAS | `id`, `transaction_id`, `ad_platform`, `channel_id`, `sample_product_id`, `objective`, `start_date`, `end_date` |
| `fixed_assets` | Gear produksi (HP, Mic, Lighting, Laptop) & depresiasi bulanan | `id`, `name`, `purchase_date`, `purchase_cost_idr`, `salvage_value_idr`, `useful_life_months`, `monthly_depreciation_idr`, `status` |
| `subscriptions` | Langganan rutin SaaS, AI, Internet | `id`, `name`, `category_id`, `wallet_id`, `amount`, `currency`, `billing_cycle`, `next_billing_date`, `is_active` |
| `tax_withholdings` | Arsip bukti potong pajak (W-8BEN 1042-S, PPh 21 Shopee, PPh 21/23 Brand) | `id`, `settlement_id`, `tax_type`, `issuer_name`, `tax_year`, `gross_amount_idr`, `tax_amount_idr`, `certificate_url` |
| `profit_envelopes` | Kantong alokasi profit (*Tax, Emergency, Reinvest, Owner*) | `id`, `name`, `allocation_percent`, `allocated_balance_idr` |

---

## 11. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kode | Kategori | Spesifikasi |
| :--- | :--- | :--- |
| `NFR-01` | **Sinkronisasi Multi-Perangkat** | Seluruh data tersimpan di database cloud terpusat; perubahan dari HP langsung terlihat di Laptop (dan sebaliknya) secara *real-time* saat terhubung internet. |
| `NFR-02` | **PWA & Mobile Usability** | Mendukung `manifest.json` + *Service Worker* agar bisa di-install ke *Home Screen* Android/iOS, navigasi ramah layar sentuh (target sentuh min. 44px), dan kompresi otomatis foto struk dari kamera HP (< 500 KB). |
| `NFR-03` | **Performa** | Muat halaman dashboard < 1,5 detik pada koneksi 4G standar; simpan transaksi < 300 ms; impor 5.000 baris CSV Shopee/TikTok Affiliate selesai < 5 detik di Laptop. |
| `NFR-04` | **Keamanan Data** | Login aman dengan sesi terenkripsi (`HTTPS/TLS 1.3`), proteksi *Row-Level Security* / isolasi workspace, *hashing* password kuat (Argon2/bcrypt), proteksi CSRF/XSS/SQL Injection, serta opsi kunci PIN/biometrik perangkat saat buka di HP. |
| `NFR-05` | **Backup & Portabilitas** | Backup database otomatis harian di cloud + fitur *One-Click Export Full Backup* (Excel/JSON) agar pemilik memiliki kontrol penuh atas data keuangannya. |
| `NFR-06` | **Lokalisasi Indonesia** | Format Rupiah (`Rp 1.500.000`), dukungan tampilan USD (`$125.50`), zona waktu `Asia/Jakarta` (WIB/WITA/WIT), serta label istilah keuangan Indonesia. |

---

## 12. Kasus Tepi (Edge Cases) & Mitigasi Risiko

| # | Skenario / Edge Case | Penanganan di Dalam Sistem |
| :-: | :--- | :--- |
| 1 | **1 Transfer Bank Lokal dari Meta Berisi Gabungan FB Pro + 2 Fanspage** | Melalui fitur **Split Settlement** pada `payout_accounts`, 1 transaksi kas masuk Bank Lokal dibagi otomatis secara proporsional ke masing-masing channel (FB Pro, Fanspage 1, Fanspage 2) berdasarkan porsi Gross USD sehingga P&L per akun tetap akurat dan saldo bank tidak terpecah ganda. |
| 2 | **Biaya Potongan Bank Koresponden / Incoming Wire Tidak Ditampilkan Rinci di Mutasi Bank** | Form pencairan bank lokal mendukung mode praktis: pengguna cukup isi **Gross USD**, **Pajak AS**, dan **Net IDR yang Benar-Benar Masuk Mutasi Bank**. Jika biaya wire tidak diketahui terpisah, selisihnya otomatis terekam rapi dalam **Kurs Efektif & Selisih Kurs/Biaya Bank** agar rekonsiliasi saldo tetap Rp 0 selisih. |
| 3 | **Shopee Affiliate Cair ke ShopeePay (Nominal Kecil) vs Langsung ke Bank Lokal (Nominal Besar)** | Akun Shopee Affiliate menyimpan `primary_bank_wallet_id` dan `fallback_ewallet_id` (ShopeePay). Pengguna memilih dompet tujuan saat mencairkan; jika masuk ShopeePay lalu ditarik ke Bank Lokal, dicatat sebagai *Internal Transfer* agar pendapatan tidak terhitung 2 kali. |
| 4 | **TikTok Shop Affiliate Ditarik Sebagian (Partial Withdraw) ke Bank Lokal** | Saldo TikTok yang sudah melewati masa retur terakumulasi di `withdrawable_balance_idr`. Pengguna bisa menarik sebagian atau seluruhnya ke Bank Lokal kapan saja sambil mencatat biaya penarikan (bila ada). |
| 5 | **1 Video Affiliate Diunggah Ulang ke FB Pro, Fanspage, IG, TikTok & YouTube** | Untuk **Shopee Affiliate**, pemetaan **Sub-ID** otomatis mengatribusikan komisi ke masing-masing platform. Jika tanpa Sub-ID, komisi dicatat di level Akun Affiliate (`Shared/Cross-Platform`) agar ROI produk tetap akurat tanpa menebak atribusi palsu. |
| 6 | **Barang Sampel Gratis (*Free Sample*) dari Seller TikTok Shop** | Masuk ke `sample_products` bertipe `FREE_SAMPLE` dengan harga beli `Rp 0`. Komisi yang dihasilkan tetap tercatat utuh dan ROI ditampilkan sebagai `Free Sample — Pure Profit` (tanpa error pembagian nol). |
| 7 | **Checkout 5 Produk Sampel Sekaligus di Shopee/TikTok dengan 1 Ongkir & Voucher Diskon** | Form beli sampel mendukung **Split Multi-Produk** dalam 1 transaksi pembayaran: ongkir dan potongan voucher dibagi otomatis secara proporsional berdasarkan harga masing-masing produk. |
| 8 | **Akun Kena Pembatasan Monetisasi / Demonetisasi atau Pesanan Affiliate Diretur** | Status payout dapat diubah ke `ON_HOLD` (banding) atau `VOID/FORFEITED` (hangus), serta mendukung entri penyesuaian negatif (*clawback*) agar proyeksi kas bank lokal tidak menyesatkan. |

---

## 13. Arsitektur Cloud & Rekomendasi Tech Stack

Karena aplikasi wajib **bisa diakses sinkron dari Laptop dan HP**, arsitektur yang paling efisien adalah **Cloud Web App + PWA** dengan biaya awal sangat rendah (dapat mulai dari *free tier* yang stabil):

| Lapisan | Rekomendasi Utama | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Frontend & PWA** | **Next.js (React + TypeScript)** + **Tailwind CSS** + **shadcn/ui** + **Serwist/PWA** | Satu basis kode melayani tampilan optimal **HP (PWA installable)** dan **Laptop (Dashboard & tabel penuh)** secara responsif. |
| **Chart & Visualisasi** | **Recharts** | Ringan di layar HP, interaktif di Laptop, cocok untuk grafik Laba Rugi, Arus Kas, dan perbandingan Shopee vs TikTok Affiliate. |
| **Backend / API** | **Next.js App Router (Server Actions / Route Handlers)** | Monolith modular yang cepat dibangun, *type-safe*, dan langsung siap di-deploy ke cloud. |
| **Database Cloud** | **PostgreSQL** *(Supabase atau Neon)* | Mendukung tipe `NUMERIC(18,2)` untuk presisi akuntansi, transaksi ACID penuh, sinkron real-time lintas perangkat, dan siap RLS untuk multi-user. |
| **ORM & Validasi** | **Prisma** atau **Drizzle ORM** + **Zod** | Validasi ketat dari form HP/Laptop sampai database, mencegah bug perhitungan finansial. |
| **Autentikasi** | **Supabase Auth** atau **Auth.js / Better Auth** | Login aman lintas HP & Laptop dengan *persistent session* yang nyaman. |
| **Penyimpanan Lampiran** | **Supabase Storage** atau **Cloudflare R2** | Menyimpan foto struk dari kamera HP, screenshot mutasi bank, dan arsip PDF bukti potong pajak (W-8BEN / PPh 21). |
| **Hosting Cloud** | **Vercel** *(atau VPS/Coolify jika ingin self-host)* | Deployment otomatis, HTTPS gratis, akses cepat dari jaringan seluler Indonesia maupun Wi-Fi laptop. |
| **CSV & Ekspor** | **PapaParse** (CSV Shopee/TikTok), **ExcelJS** (Excel), **React-PDF** (PDF) | Parsing ribuan baris CSV Shopee/TikTok cepat di browser Laptop dan cetak laporan rapi. |

---

## 14. Prioritas Fitur (MoSCoW) & Rencana Pengembangan

### Matriks Prioritas (MoSCoW)

- **Must Have (Wajib — MVP v1.0)**:
  - Akses Cloud **Laptop & HP (Web + PWA)** dengan login & sinkronisasi *real-time*.
  - Manajemen Multi-Platform & Akun (FB Pro, Fanspage, IG, TikTok, YouTube), **Meta Payout Account** (Bank Lokal), serta **Shopee Affiliate** (Sub-ID) & **TikTok Shop Affiliate** (Withdrawable Balance).
  - Multi-Dompet Lokal (Rekening Bank Lokal, ShopeePay/E-Wallet, Kas, Kartu Ads), Transfer Internal, Modal & Prive.
  - Pencatatan Piutang Payout & **Form Pencairan Bank Lokal** (USD→IDR, W-8BEN, Wire Fee, Selisih Kurs, Split Settlement, PPh 21 Shopee, Withdraw TikTok).
  - Pencatatan Pengeluaran (Sampel Beli/Free Sample, Meta/TikTok Ads, SaaS, OPEX) + **Pelacak ROI Produk Sampel**.
  - Dashboard Ringkasan (Kas Bank Lokal, Piutang Pending, Laba Bersih, Kalender Payout) + Laporan Laba Rugi (Akrual & Kas), Arus Kas & Ekspor Excel/CSV.
- **Should Have (Penting — v1.5)**:
  - **Impor CSV Otomatis** khusus **Shopee Affiliate** & **TikTok Shop Affiliate**.
  - Aset Tetap / Gear Produksi & Penyusutan Bulanan.
  - Alokasi Profit (*Profit Envelopes*: Pajak, Dana Darurat, Reinvestasi, Gaji Owner) & Pengingat Langganan SaaS.
  - Analitik ROAS Meta/TikTok Ads & Modul Brand Deal / Endorsement.
- **Could Have (Nilai Tambah — v2.0)**:
  - Multi-User (RBAC) & Bagi Hasil Tim (*Revenue Share*).
  - OCR Struk & Screenshot Payout via Kamera HP.
  - Neraca Lengkap & Rekap Pajak Tahunan Otomatis.
- **Won't Have (Di Luar Ruang Lingkup Saat Ini)**:
  - *Auto-scraping* login langsung ke akun Meta/Shopee/TikTok (berisiko terhadap keamanan akun kreator — diganti **Impor CSV resmi**).
  - Pelaporan e-Filing langsung ke DJP (aplikasi menyediakan rekap siap lapor).

### Estimasi Rencana Sprint Pengembangan (MVP v1.0)

| Sprint | Fokus Deliverable |
| :--- | :--- |
| **Sprint 1 (Fondasi Cloud, PWA & Master Data)** | Setup Next.js + PWA + PostgreSQL Cloud + Auth (sinkron Laptop & HP), CRUD Channel (FB Pro, Fanspage, IG, TikTok, YT), Meta Payout Account, Akun Shopee & TikTok Affiliate (+ Sub-ID), Multi-Dompet Bank Lokal & E-Wallet, serta Kategori. |
| **Sprint 2 (Buku Kas Mobile-First & Transaksi)** | UI Quick-Add di HP (< 15 detik), unggah foto struk dari kamera HP/Laptop, Transfer Antar Dompet (misal ShopeePay → Bank Lokal), Modal & Prive, serta Rekonsiliasi Saldo Bank. |
| **Sprint 3 (Payout Bank Lokal & Sample ROI)** | Modul Piutang Payout, Progres Threshold Meta (\$100), **Settlement ke Bank Lokal** (Split FB Pro/Fanspage, W-8BEN, Wire Fee, Selisih Kurs), Alur Cair Shopee (PPh 21) & Withdraw TikTok Affiliate, serta Katalog Produk Sampel (Beli & Free Sample) + Kalkulasi ROI/BEP. |
| **Sprint 4 (Dashboard, Laporan & Rilis MVP)** | Dashboard Eksekutif responsif HP & Laptop, Kalender Payout, Analitik Profit per Platform & Shopee vs TikTok Affiliate, Laporan Laba Rugi (Akrual & Kas), Arus Kas, Ekspor Excel/PDF, pengujian akurasi angka, dan deploy cloud. |

---

## 15. Ringkasan Keputusan Terkonfirmasi

| Aspek | Keputusan Final (v1.1) |
| :--- | :--- |
| **Akses Perangkat** | **Laptop & HP** — Cloud Web App responsif + **PWA** (sinkronisasi data *real-time*). |
| **Jalur Pencairan Utama** | **Rekening Bank Lokal Indonesia (IDR)** — langsung untuk Meta (FB Pro & Fanspage), YouTube AdSense, Shopee Affiliate (plus jalur ShopeePay → Bank untuk nominal kecil), dan Withdraw TikTok Shop Affiliate. |
| **Program Affiliate Utama** | **Shopee Affiliate** (dukungan Sub-ID 1–5 & PPh 21) dan **TikTok Shop Affiliate** (dukungan saldo *withdrawable*, masa tunggu settlement, dan *Free Sample*). |
| **Ekspansi Platform** | Aktif awal **FB Pro (MK)** & **Fanspage**, struktur data siap langsung dipakai untuk **Instagram, TikTok, dan YouTube**. |
| **Skema Pajak Default** | Dapat dikonfigurasi di Pengaturan (opsi bawaan: **PPh Final UMKM 0,5%** atau **Persentase Custom / NPPN**) + arsip bukti potong **W-8BEN (1042-S)** & **PPh 21 Shopee**. |
