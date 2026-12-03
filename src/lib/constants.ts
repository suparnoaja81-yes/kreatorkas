export const PLATFORM_META: Record<
  string,
  { label: string; shortLabel: string; color: string; bgClass: string }
> = {
  FB_PRO: {
    label: "Facebook Pro",
    shortLabel: "FB Pro",
    color: "#2563eb",
    bgClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  FB_FANSPAGE: {
    label: "Facebook Fanspage",
    shortLabel: "Fanspage",
    color: "#3b82f6",
    bgClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  INSTAGRAM: {
    label: "Instagram",
    shortLabel: "IG",
    color: "#ec4899",
    bgClass: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  },
  TIKTOK: {
    label: "TikTok",
    shortLabel: "TikTok",
    color: "#14b8a6",
    bgClass: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  },
  YOUTUBE: {
    label: "YouTube",
    shortLabel: "YouTube",
    color: "#ef4444",
    bgClass: "bg-red-500/15 text-red-300 border-red-500/30",
  },
  OTHER: {
    label: "Platform Lainnya",
    shortLabel: "Lainnya",
    color: "#64748b",
    bgClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
};

export const MONETIZATION_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  MK_ACTIVE: {
    label: "MK Aktif",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  ADSENSE_ACTIVE: {
    label: "AdSense Aktif",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  NOT_MONETIZED: {
    label: "Belum Monet / Affiliate",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
  WARNING: {
    label: "Pembatasan / Warning",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  DEMONETIZED: {
    label: "Demonetisasi",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};

export const PAYOUT_STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  ESTIMATED: {
    label: "Estimasi Berjalan",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
  PENDING_THRESHOLD: {
    label: "Menunggu Threshold",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  READY_TO_WITHDRAW: {
    label: "Siap Tarik (TikTok)",
    badgeClass: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  },
  SCHEDULED: {
    label: "Dijadwalkan Cair",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  ON_HOLD: {
    label: "Ditahan (On Hold)",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  },
  PAID: {
    label: "Cair ke Bank",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  VOID: {
    label: "Batal / Hangus",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};

export const PAYOUT_SOURCE_META: Record<string, { label: string; color: string }> = {
  META_MK: { label: "Meta MK (FB Pro / Fanspage)", color: "#2563eb" },
  SHOPEE_AFFILIATE: { label: "Shopee Affiliate", color: "#f97316" },
  TIKTOK_AFFILIATE: { label: "TikTok Shop Affiliate", color: "#14b8a6" },
  YOUTUBE_ADSENSE: { label: "YouTube AdSense", color: "#ef4444" },
  ENDORSEMENT: { label: "Endorsement / Brand Deal", color: "#a855f7" },
  OTHER: { label: "Sumber Lainnya", color: "#64748b" },
};

export const WALLET_TYPE_LABELS: Record<string, string> = {
  BANK_LOCAL: "Rekening Bank Lokal",
  EWALLET: "E-Wallet (ShopeePay/DANA/GoPay)",
  CASH: "Kas Tunai",
  CREDIT_CARD: "Kartu Kredit / PayLater Ads",
};

export const TRANSACTION_TYPE_META: Record<
  string,
  { label: string; sign: "+" | "-" | "↔"; badgeClass: string }
> = {
  INCOME: {
    label: "Pemasukan",
    sign: "+",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  EXPENSE: {
    label: "Pengeluaran",
    sign: "-",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  TRANSFER_OUT: {
    label: "Transfer Keluar",
    sign: "↔",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  TRANSFER_IN: {
    label: "Transfer Masuk",
    sign: "↔",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  CAPITAL_IN: {
    label: "Setoran Modal",
    sign: "+",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  },
  OWNER_SALARY: {
    label: "Gaji Pemilik",
    sign: "-",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  OWNER_DRAW: {
    label: "Prive (Pribadi)",
    sign: "-",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
};

export const SAMPLE_STATUS_LABELS: Record<string, string> = {
  ACTIVE_FILMING: "Aktif Syuting",
  IN_STOCK: "Tersimpan di Stok",
  SOLD_PRELOVED: "Terjual Preloved",
  PERSONAL_USE: "Dipakai Pribadi (Prive)",
  DISPOSED: "Rusak / Diberikan",
};

export const AFFILIATE_NETWORK_LABELS: Record<string, string> = {
  SHOPEE: "Shopee Affiliate",
  TIKTOK_SHOP: "TikTok Shop Affiliate",
  OTHER: "Affiliate Lainnya",
};

export const DEFAULT_CATEGORIES = [
  // INCOME
  { name: "Payout Meta MK (FB Pro / Fanspage)", type: "INCOME", group: "MONETIZATION", color: "#2563eb" },
  { name: "Komisi Shopee Affiliate", type: "INCOME", group: "AFFILIATE", color: "#f97316" },
  { name: "Komisi TikTok Shop Affiliate", type: "INCOME", group: "AFFILIATE", color: "#14b8a6" },
  { name: "YouTube AdSense", type: "INCOME", group: "MONETIZATION", color: "#ef4444" },
  { name: "Endorsement / Paid Promote", type: "INCOME", group: "ENDORSEMENT", color: "#a855f7" },
  { name: "Penjualan Barang Sampel (Preloved)", type: "INCOME", group: "RECOVERY", color: "#10b981" },
  { name: "Pendapatan Bisnis Lainnya", type: "INCOME", group: "MONETIZATION", color: "#06b6d4" },

  // EXPENSE - COGS
  { name: "Pembelian Produk Sampel Affiliate", type: "EXPENSE", group: "COGS", color: "#f59e0b" },
  { name: "Biaya Iklan / Boost (Meta / TikTok Ads)", type: "EXPENSE", group: "COGS", color: "#ef4444" },
  { name: "Properti & Konsumsi Syuting", type: "EXPENSE", group: "COGS", color: "#f97316" },
  { name: "Fee Freelancer / Editor / Talent", type: "EXPENSE", group: "COGS", color: "#ec4899" },

  // EXPENSE - OPEX
  { name: "Langganan Software & AI (CapCut/Canva/AI)", type: "EXPENSE", group: "OPEX", color: "#8b5cf6" },
  { name: "Internet, Wi-Fi & Kuota Akun", type: "EXPENSE", group: "OPEX", color: "#3b82f6" },
  { name: "Listrik & Operasional Studio", type: "EXPENSE", group: "OPEX", color: "#64748b" },
  { name: "Biaya Admin & Provisi Bank Lokal", type: "EXPENSE", group: "OPEX", color: "#94a3b8" },
  { name: "Pembayaran Pajak Bisnis", type: "EXPENSE", group: "OPEX", color: "#dc2626" },

  // EXPENSE - CAPEX
  { name: "Pembelian Gear / Aset Produksi", type: "EXPENSE", group: "CAPEX", color: "#0ea5e9" },
] as const;
