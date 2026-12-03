"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import {
  MONETIZATION_STATUS_META,
  PLATFORM_META,
  AFFILIATE_NETWORK_LABELS,
} from "@/lib/constants";
import { formatIDR, formatUSD } from "@/lib/money";
import { Plus, Tv, Landmark, Tag, ShoppingBag, Trash2, Loader2 } from "lucide-react";

interface WalletItem {
  id: string;
  name: string;
  walletType: string;
}

interface PayoutAccountItem {
  id: string;
  provider: string;
  name: string;
  currency: string;
  minThreshold: number;
  defaultTaxRate: number;
  destinationWallet: WalletItem | null;
  channels: { id: string; name: string }[];
}

interface ChannelItem {
  id: string;
  platformType: string;
  name: string;
  handle: string | null;
  niche: string | null;
  monetizationStatus: string;
  payoutAccount: PayoutAccountItem | null;
}

interface SubIdItem {
  id: string;
  subIdCode: string;
  label: string | null;
  channel: { id: string; name: string } | null;
}

interface AffiliateItem {
  id: string;
  networkType: string;
  accountName: string;
  hasNpwp: boolean;
  defaultTaxRate: number;
  withdrawableBalanceIdr: number;
  primaryBankWallet: WalletItem | null;
  fallbackEwallet: WalletItem | null;
  subIdMappings: SubIdItem[];
}

export default function PlatformPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [payoutAccounts, setPayoutAccounts] = useState<PayoutAccountItem[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateItem[]>([]);
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [channelModal, setChannelModal] = useState(false);
  const [payoutAccModal, setPayoutAccModal] = useState(false);
  const [affiliateModal, setAffiliateModal] = useState(false);
  const [subIdModal, setSubIdModal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form States
  const [chForm, setChForm] = useState({
    platformType: "FB_FANSPAGE",
    name: "",
    handle: "",
    niche: "",
    monetizationStatus: "NOT_MONETIZED",
    payoutAccountId: "",
  });

  const [paForm, setPaForm] = useState({
    provider: "META",
    name: "",
    currency: "USD",
    minThreshold: "100",
    defaultTaxRate: "10",
    destinationWalletId: "",
    notes: "",
  });

  const [affForm, setAffForm] = useState({
    networkType: "SHOPEE",
    accountName: "",
    hasNpwp: true,
    defaultTaxRate: "2.5",
    primaryBankWalletId: "",
    fallbackEwalletId: "",
  });

  const [subIdForm, setSubIdForm] = useState({
    subIdCode: "",
    channelId: "",
    label: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, paRes, aRes, wRes] = await Promise.all([
        fetch("/api/channels").then((r) => r.json()),
        fetch("/api/payout-accounts").then((r) => r.json()),
        fetch("/api/affiliates").then((r) => r.json()),
        fetch("/api/wallets").then((r) => r.json()),
      ]);
      setChannels(cRes.channels || []);
      setPayoutAccounts(paRes.payoutAccounts || []);
      setAffiliates(aRes.affiliates || []);
      setWallets(wRes.wallets || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("kreatorkas:refresh", handler);
    return () => window.removeEventListener("kreatorkas:refresh", handler);
  }, [loadData]);

  async function createChannel(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/channels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...chForm,
          payoutAccountId: chForm.payoutAccountId || null,
        }),
      });
      if (res.ok) {
        setChannelModal(false);
        setChForm({
          platformType: "FB_FANSPAGE",
          name: "",
          handle: "",
          niche: "",
          monetizationStatus: "NOT_MONETIZED",
          payoutAccountId: "",
        });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateChannelStatus(id: string, monetizationStatus: string) {
    await fetch(`/api/channels/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monetizationStatus }),
    });
    loadData();
  }

  async function createPayoutAccount(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/payout-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...paForm,
          minThreshold: Number(paForm.minThreshold),
          defaultTaxRate: Number(paForm.defaultTaxRate),
          destinationWalletId: paForm.destinationWalletId || null,
        }),
      });
      if (res.ok) {
        setPayoutAccModal(false);
        setPaForm({
          provider: "META",
          name: "",
          currency: "USD",
          minThreshold: "100",
          defaultTaxRate: "10",
          destinationWalletId: "",
          notes: "",
        });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function createAffiliate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...affForm,
          defaultTaxRate: Number(affForm.defaultTaxRate),
          primaryBankWalletId: affForm.primaryBankWalletId || null,
          fallbackEwalletId: affForm.fallbackEwalletId || null,
        }),
      });
      if (res.ok) {
        setAffiliateModal(false);
        setAffForm({
          networkType: "SHOPEE",
          accountName: "",
          hasNpwp: true,
          defaultTaxRate: "2.5",
          primaryBankWalletId: "",
          fallbackEwalletId: "",
        });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function addSubId(e: React.FormEvent) {
    e.preventDefault();
    if (!subIdModal) return;
    setSaving(true);
    try {
      const res = await fetch("/api/affiliates/subids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          affiliateAccountId: subIdModal,
          subIdCode: subIdForm.subIdCode,
          channelId: subIdForm.channelId || null,
          label: subIdForm.label,
        }),
      });
      if (res.ok) {
        setSubIdModal(null);
        setSubIdForm({ subIdCode: "", channelId: "", label: "" });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubId(id: string) {
    await fetch(`/api/affiliates/subids?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    loadData();
  }

  const bankWallets = wallets.filter((w) => w.walletType === "BANK_LOCAL");
  const ewallets = wallets.filter((w) => w.walletType === "EWALLET");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Platform, Akun & Affiliate</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Kelola FB Pro MK, Fanspage, rencana ekspansi IG/TikTok/YouTube, Akun Payout Bank Lokal & Sub-ID Shopee
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setChannelModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Channel
          </button>
          <button
            type="button"
            onClick={() => setPayoutAccModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium border border-slate-700"
          >
            + Akun Payout
          </button>
          <button
            type="button"
            onClick={() => setAffiliateModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium border border-slate-700"
          >
            + Akun Affiliate
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : (
        <>
          {/* Section 1: Channels */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Tv className="w-4 h-4 text-blue-400" />
              Channel & Aset Media ({channels.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {channels.map((ch) => {
                const pMeta = PLATFORM_META[ch.platformType] || PLATFORM_META.OTHER;
                const mMeta =
                  MONETIZATION_STATUS_META[ch.monetizationStatus] ||
                  MONETIZATION_STATUS_META.NOT_MONETIZED;
                return (
                  <div
                    key={ch.id}
                    className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${pMeta.bgClass}`}
                        >
                          {pMeta.label}
                        </span>
                        <select
                          value={ch.monetizationStatus}
                          onChange={(e) => updateChannelStatus(ch.id, e.target.value)}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border bg-slate-900 ${mMeta.badgeClass}`}
                        >
                          {Object.entries(MONETIZATION_STATUS_META).map(([k, v]) => (
                            <option key={k} value={k} className="bg-slate-900 text-white">
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <h3 className="text-base font-bold text-white mt-2.5">{ch.name}</h3>
                      {ch.handle && <p className="text-xs text-slate-400">{ch.handle}</p>}
                      {ch.niche && (
                        <p className="text-xs text-slate-500 mt-1">Niche: {ch.niche}</p>
                      )}
                    </div>
                    <div className="pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-400">
                      Payout Account:{" "}
                      <span className="text-slate-200 font-medium">
                        {ch.payoutAccount ? ch.payoutAccount.name : "Belum ditautkan"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 2: Meta / AdSense Payout Accounts -> Bank Lokal */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-400" />
              Akun Payout Platform ke Bank Lokal ({payoutAccounts.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {payoutAccounts.map((pa) => (
                <div
                  key={pa.id}
                  className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-400">
                        {pa.provider} • {pa.currency}
                      </span>
                      <h3 className="text-base font-bold text-white mt-0.5">{pa.name}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-amber-300">
                      Min: {pa.currency === "USD" ? formatUSD(pa.minThreshold) : formatIDR(pa.minThreshold)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                      <p className="text-slate-400 text-[11px]">Bank Lokal Tujuan</p>
                      <p className="text-white font-medium mt-0.5">
                        {pa.destinationWallet?.name || "Belum dipilih"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                      <p className="text-slate-400 text-[11px]">Preset Pajak Potong</p>
                      <p className="text-white font-medium mt-0.5">
                        {pa.defaultTaxRate}% (W-8BEN)
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">
                    Channel tertaut:{" "}
                    <span className="text-slate-200">
                      {pa.channels.length > 0
                        ? pa.channels.map((c) => c.name).join(", ")
                        : "Belum ada"}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Affiliate Accounts (Shopee & TikTok Shop) + Sub-ID Mapping */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-orange-400" />
              Akun Affiliate (Shopee & TikTok Shop) & Pemetaan Sub-ID
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {affiliates.map((aff) => (
                <div
                  key={aff.id}
                  className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          aff.networkType === "SHOPEE"
                            ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
                            : "bg-teal-500/15 text-teal-300 border-teal-500/30"
                        }`}
                      >
                        {AFFILIATE_NETWORK_LABELS[aff.networkType] || aff.networkType}
                      </span>
                      <h3 className="text-base font-bold text-white mt-1.5">{aff.accountName}</h3>
                    </div>
                    {aff.networkType === "TIKTOK_SHOP" && (
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400">Saldo Siap Tarik</p>
                        <p className="text-sm font-bold font-mono text-teal-400">
                          {formatIDR(aff.withdrawableBalanceIdr)}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                      <p className="text-slate-400 text-[11px]">Bank Lokal Utama</p>
                      <p className="text-white font-medium mt-0.5">
                        {aff.primaryBankWallet?.name || "-"}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                      <p className="text-slate-400 text-[11px]">
                        {aff.networkType === "SHOPEE" ? "Dompet Nominal Kecil / Pajak" : "Pajak Default"}
                      </p>
                      <p className="text-white font-medium mt-0.5">
                        {aff.networkType === "SHOPEE"
                          ? `${aff.fallbackEwallet?.name || "ShopeePay"} • PPh ${aff.defaultTaxRate}%`
                          : `${aff.defaultTaxRate}% • ${aff.hasNpwp ? "NPWP Aktif" : "Non-NPWP"}`}
                      </p>
                    </div>
                  </div>

                  {/* Sub-ID Mappings */}
                  <div className="pt-3 border-t border-slate-800/80">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-emerald-400" />
                        Pemetaan Sub-ID ke Channel
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubIdModal(aff.id)}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
                      >
                        + Tambah Sub-ID
                      </button>
                    </div>
                    {aff.subIdMappings.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        Belum ada pemetaan Sub-ID. Tambahkan Sub-ID (misal: fbpro, fp_rumah, ig_bio) agar komisi otomatis terhubung ke channel sumbernya.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {aff.subIdMappings.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-semibold text-orange-300 bg-orange-500/10 px-2 py-0.5 rounded">
                                {m.subIdCode}
                              </span>
                              <span className="text-slate-400">→</span>
                              <span className="text-white font-medium truncate">
                                {m.channel?.name || "Lintas Platform"}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteSubId(m.id)}
                              className="text-slate-500 hover:text-rose-400 p-1"
                              title="Hapus Sub-ID"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Modal: Tambah Channel */}
      <Modal
        open={channelModal}
        onClose={() => setChannelModal(false)}
        title="Tambah Channel / Akun Media"
        subtitle="Tambahkan FB Pro, Fanspage baru, Instagram, TikTok, atau YouTube"
      >
        <form onSubmit={createChannel} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Platform</label>
            <select
              value={chForm.platformType}
              onChange={(e) => setChForm({ ...chForm, platformType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              {Object.entries(PLATFORM_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Akun / Channel</label>
            <input
              type="text"
              required
              value={chForm.name}
              onChange={(e) => setChForm({ ...chForm, name: e.target.value })}
              placeholder="Contoh: Fanspage Gadget Hemat / TikTok Akun 2"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Handle / URL</label>
              <input
                type="text"
                value={chForm.handle}
                onChange={(e) => setChForm({ ...chForm, handle: e.target.value })}
                placeholder="@akun.anda"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Niche Konten</label>
              <input
                type="text"
                value={chForm.niche}
                onChange={(e) => setChForm({ ...chForm, niche: e.target.value })}
                placeholder="Dapur / Skincare / Gadget"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Status Monetisasi</label>
              <select
                value={chForm.monetizationStatus}
                onChange={(e) => setChForm({ ...chForm, monetizationStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                {Object.entries(MONETIZATION_STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Akun Payout (Opsional)
              </label>
              <select
                value={chForm.payoutAccountId}
                onChange={(e) => setChForm({ ...chForm, payoutAccountId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="">Tidak ditautkan</option>
                {payoutAccounts.map((pa) => (
                  <option key={pa.id} value={pa.id}>
                    {pa.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Channel"}
          </button>
        </form>
      </Modal>

      {/* Modal: Tambah Payout Account */}
      <Modal
        open={payoutAccModal}
        onClose={() => setPayoutAccModal(false)}
        title="Tambah Akun Payout Bank Lokal"
        subtitle="Untuk pencairan Meta (FB Pro & Fanspage) atau YouTube AdSense ke Bank Lokal"
      >
        <form onSubmit={createPayoutAccount} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Penyedia</label>
              <select
                value={paForm.provider}
                onChange={(e) => setPaForm({ ...paForm, provider: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="META">Meta (FB Pro / Fanspage)</option>
                <option value="ADSENSE">YouTube AdSense</option>
                <option value="OTHER">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Mata Uang Asal</label>
              <select
                value={paForm.currency}
                onChange={(e) => setPaForm({ ...paForm, currency: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="USD">USD ($)</option>
                <option value="IDR">IDR (Rp)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Akun Payout</label>
            <input
              type="text"
              required
              value={paForm.name}
              onChange={(e) => setPaForm({ ...paForm, name: e.target.value })}
              placeholder="Contoh: Meta Payout Fanspage 2 (Mandiri)"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Minimum Threshold
              </label>
              <input
                type="number"
                required
                value={paForm.minThreshold}
                onChange={(e) => setPaForm({ ...paForm, minThreshold: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Pajak Potong Default (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={paForm.defaultTaxRate}
                onChange={(e) => setPaForm({ ...paForm, defaultTaxRate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Rekening Bank Lokal Tujuan
            </label>
            <select
              value={paForm.destinationWalletId}
              onChange={(e) => setPaForm({ ...paForm, destinationWalletId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              <option value="">-- Pilih Bank Lokal --</option>
              {bankWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Akun Payout"}
          </button>
        </form>
      </Modal>

      {/* Modal: Tambah Affiliate Account */}
      <Modal
        open={affiliateModal}
        onClose={() => setAffiliateModal(false)}
        title="Tambah Akun Affiliate"
        subtitle="Shopee Affiliate atau TikTok Shop Affiliate"
      >
        <form onSubmit={createAffiliate} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Program Affiliate</label>
            <select
              value={affForm.networkType}
              onChange={(e) =>
                setAffForm({
                  ...affForm,
                  networkType: e.target.value,
                  defaultTaxRate: e.target.value === "SHOPEE" ? "2.5" : "0",
                })
              }
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              <option value="SHOPEE">Shopee Affiliate</option>
              <option value="TIKTOK_SHOP">TikTok Shop Affiliate</option>
              <option value="OTHER">Affiliate Lainnya</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Akun Affiliate</label>
            <input
              type="text"
              required
              value={affForm.accountName}
              onChange={(e) => setAffForm({ ...affForm, accountName: e.target.value })}
              placeholder="Contoh: Shopee Affiliate Akun 2 / TikTok Creator B"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Bank Lokal Pencairan
              </label>
              <select
                value={affForm.primaryBankWalletId}
                onChange={(e) => setAffForm({ ...affForm, primaryBankWalletId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="">-- Pilih Bank --</option>
                {bankWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Estimasi PPh 21 (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={affForm.defaultTaxRate}
                onChange={(e) => setAffForm({ ...affForm, defaultTaxRate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
          </div>
          {affForm.networkType === "SHOPEE" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                E-Wallet Cadangan Nominal Kecil (ShopeePay)
              </label>
              <select
                value={affForm.fallbackEwalletId}
                onChange={(e) => setAffForm({ ...affForm, fallbackEwalletId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="">-- Opsional --</option>
                {ewallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Akun Affiliate"}
          </button>
        </form>
      </Modal>

      {/* Modal: Tambah Sub-ID */}
      <Modal
        open={Boolean(subIdModal)}
        onClose={() => setSubIdModal(null)}
        title="Petakan Sub-ID Affiliate ke Channel"
        subtitle="Contoh: Sub-ID 'fbpro' → FB Pro Utama, 'fp_dapur' → Fanspage Dapur"
      >
        <form onSubmit={addSubId} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Kode Sub-ID</label>
            <input
              type="text"
              required
              value={subIdForm.subIdCode}
              onChange={(e) => setSubIdForm({ ...subIdForm, subIdCode: e.target.value })}
              placeholder="Contoh: fbpro / fp_rumah / ig_reels / yt_short"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Channel Sumber Trafik
            </label>
            <select
              value={subIdForm.channelId}
              onChange={(e) => setSubIdForm({ ...subIdForm, channelId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              <option value="">Shared / Lintas Platform</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Keterangan (Opsional)
            </label>
            <input
              type="text"
              value={subIdForm.label}
              onChange={(e) => setSubIdForm({ ...subIdForm, label: e.target.value })}
              placeholder="Contoh: Link kolom komentar Reels"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Pemetaan Sub-ID"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
