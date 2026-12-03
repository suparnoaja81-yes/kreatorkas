"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { SAMPLE_STATUS_LABELS, AFFILIATE_NETWORK_LABELS } from "@/lib/constants";
import { formatDateID, formatIDR } from "@/lib/money";
import {
  ShoppingBag,
  Plus,
  TrendingUp,
  Gift,
  Coins,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface SampleItem {
  id: string;
  name: string;
  marketplace: string;
  acquisitionType: string;
  niche: string | null;
  purchaseCostIdr: number;
  shippingCostIdr: number;
  prelovedRecoveryIdr: number;
  status: string;
  acquiredAt: string;
  notes: string | null;
  targetChannel: { id: string; name: string } | null;
  metrics: {
    estimatedCommissionIdr: number;
    validatedCommissionIdr: number;
    adSpendIdr: number;
    totalCostIdr: number;
    totalReturnIdr: number;
    netProfitIdr: number;
    roiPercent: number | null;
    bepStatus: "BEP_PROFIT" | "BELUM_BEP" | "BONCOS" | "FREE_SAMPLE";
  };
}

interface CommissionItem {
  id: string;
  subId: string | null;
  productName: string;
  estimatedCommissionIdr: number;
  validatedCommissionIdr: number;
  status: string;
  orderDate: string;
  affiliateAccount: { id: string; accountName: string; networkType: string };
  channel: { id: string; name: string } | null;
  sampleProduct: { id: string; name: string } | null;
}

export default function AffiliatePage() {
  const [tab, setTab] = useState<"SAMPLES" | "COMMISSIONS">("SAMPLES");
  const [samples, setSamples] = useState<SampleItem[]>([]);
  const [commissions, setCommissions] = useState<CommissionItem[]>([]);
  const [affiliates, setAffiliates] = useState<{ id: string; accountName: string; networkType: string }[]>([]);
  const [channels, setChannels] = useState<{ id: string; name: string }[]>([]);
  const [wallets, setWallets] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [sampleModal, setSampleModal] = useState(false);
  const [commModal, setCommModal] = useState(false);
  const [statusModal, setStatusModal] = useState<SampleItem | null>(null);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const [sampleForm, setSampleForm] = useState({
    name: "",
    marketplace: "SHOPEE",
    acquisitionType: "PURCHASED",
    niche: "",
    purchaseCostIdr: "",
    shippingCostIdr: "0",
    targetChannelId: "",
    acquiredAt: today,
    recordExpense: true,
    walletId: "",
    notes: "",
  });

  const [commForm, setCommForm] = useState({
    affiliateAccountId: "",
    sampleProductId: "",
    channelId: "",
    subId: "",
    productName: "",
    estimatedCommissionIdr: "",
    status: "ESTIMATED",
    orderDate: today,
  });

  const [statusForm, setStatusForm] = useState({
    status: "ACTIVE_FILMING",
    prelovedSaleAmountIdr: "",
    walletId: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes, aRes, chRes, wRes] = await Promise.all([
        fetch("/api/samples").then((r) => r.json()),
        fetch("/api/commissions").then((r) => r.json()),
        fetch("/api/affiliates").then((r) => r.json()),
        fetch("/api/channels").then((r) => r.json()),
        fetch("/api/wallets").then((r) => r.json()),
      ]);
      setSamples(sRes.samples || []);
      setCommissions(cRes.commissions || []);
      const affList = aRes.affiliates || [];
      setAffiliates(affList);
      setChannels(chRes.channels || []);
      const wList = wRes.wallets || [];
      setWallets(wList);
      if (wList.length > 0 && !sampleForm.walletId) {
        setSampleForm((f) => ({ ...f, walletId: wList[0].id }));
      }
      if (affList.length > 0 && !commForm.affiliateAccountId) {
        setCommForm((f) => ({ ...f, affiliateAccountId: affList[0].id }));
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("kreatorkas:refresh", handler);
    return () => window.removeEventListener("kreatorkas:refresh", handler);
  }, [loadData]);

  async function createSample(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sampleForm,
          purchaseCostIdr:
            sampleForm.acquisitionType === "FREE_SAMPLE"
              ? 0
              : Number(sampleForm.purchaseCostIdr || 0),
          shippingCostIdr: Number(sampleForm.shippingCostIdr || 0),
          targetChannelId: sampleForm.targetChannelId || null,
          walletId: sampleForm.recordExpense ? sampleForm.walletId || null : null,
        }),
      });
      if (res.ok) {
        setSampleModal(false);
        setSampleForm({
          ...sampleForm,
          name: "",
          niche: "",
          purchaseCostIdr: "",
          shippingCostIdr: "0",
          notes: "",
        });
        window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function createCommission(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/commissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...commForm,
          sampleProductId: commForm.sampleProductId || null,
          channelId: commForm.channelId || null,
          estimatedCommissionIdr: Number(commForm.estimatedCommissionIdr || 0),
        }),
      });
      if (res.ok) {
        setCommModal(false);
        setCommForm({
          ...commForm,
          sampleProductId: "",
          subId: "",
          productName: "",
          estimatedCommissionIdr: "",
        });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateSampleStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!statusModal) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/samples/${statusModal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusForm.status,
          prelovedSaleAmountIdr:
            statusForm.status === "SOLD_PRELOVED"
              ? Number(statusForm.prelovedSaleAmountIdr || 0)
              : 0,
          walletId:
            statusForm.status === "SOLD_PRELOVED" ? statusForm.walletId || null : null,
        }),
      });
      if (res.ok) {
        setStatusModal(null);
        window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateCommissionStatus(id: string, status: string) {
    await fetch(`/api/commissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  const totalSampleCost = samples.reduce((s, x) => s + x.metrics.totalCostIdr, 0);
  const totalSampleReturn = samples.reduce((s, x) => s + x.metrics.totalReturnIdr, 0);
  const shopeeTotal = commissions
    .filter((c) => c.affiliateAccount.networkType === "SHOPEE" && c.status !== "VOID")
    .reduce((s, c) => s + (c.validatedCommissionIdr || c.estimatedCommissionIdr), 0);
  const tiktokTotal = commissions
    .filter((c) => c.affiliateAccount.networkType === "TIKTOK_SHOP" && c.status !== "VOID")
    .reduce((s, c) => s + (c.validatedCommissionIdr || c.estimatedCommissionIdr), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Affiliate & ROI Produk Sampel</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Ukur profitabilitas tiap produk sampel (Shopee & Free Sample TikTok) serta lacak komisi lintas Sub-ID
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCommModal(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Coins className="w-4 h-4" />
            Catat Komisi
          </button>
          <button
            type="button"
            onClick={() => setSampleModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Produk Sampel
          </button>
        </div>
      </div>

      {/* KPI Comparison Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-orange-300 font-medium">Komisi Shopee Affiliate</p>
          <p className="text-lg font-bold font-mono tabular-nums text-white mt-1">
            {formatIDR(shopeeTotal)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-teal-300 font-medium">Komisi TikTok Affiliate</p>
          <p className="text-lg font-bold font-mono tabular-nums text-white mt-1">
            {formatIDR(tiktokTotal)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-slate-400">Total Biaya Sampel + Ads</p>
          <p className="text-lg font-bold font-mono tabular-nums text-rose-400 mt-1">
            {formatIDR(totalSampleCost)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-emerald-300">Net Profit Produk Sampel</p>
          <p
            className={`text-lg font-bold font-mono tabular-nums mt-1 ${
              totalSampleReturn - totalSampleCost >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatIDR(totalSampleReturn - totalSampleCost, { showSign: true })}
          </p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("SAMPLES")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
            tab === "SAMPLES"
              ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
              : "bg-slate-900 border-slate-800 text-slate-400"
          }`}
        >
          Katalog Sampel & ROI ({samples.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("COMMISSIONS")}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
            tab === "COMMISSIONS"
              ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
              : "bg-slate-900 border-slate-800 text-slate-400"
          }`}
        >
          Detail Komisi Shopee & TikTok ({commissions.length})
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : tab === "SAMPLES" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {samples.map((s) => {
            const bepBadge =
              s.metrics.bepStatus === "FREE_SAMPLE"
                ? { label: "Free Sample (Pure Profit)", cls: "bg-teal-500/15 text-teal-300 border-teal-500/30" }
                : s.metrics.bepStatus === "BEP_PROFIT"
                ? { label: `Sudah BEP • ROI +${s.metrics.roiPercent}%`, cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
                : s.metrics.bepStatus === "BONCOS"
                ? { label: `Belum BEP • ROI ${s.metrics.roiPercent}%`, cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" }
                : { label: "Belum BEP (0 Komisi)", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" };

            return (
              <div
                key={s.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          s.marketplace === "TIKTOK_SHOP"
                            ? "bg-teal-500/15 text-teal-300 border-teal-500/30"
                            : "bg-orange-500/15 text-orange-300 border-orange-500/30"
                        }`}
                      >
                        {s.marketplace === "TIKTOK_SHOP" ? "TikTok Shop" : "Shopee"}
                      </span>
                      {s.acquisitionType === "FREE_SAMPLE" && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-500/15 text-purple-300 border border-purple-500/30 inline-flex items-center gap-1">
                          <Gift className="w-3 h-3" />
                          Gratis
                        </span>
                      )}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${bepBadge.cls}`}>
                      {bepBadge.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white">{s.name}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatDateID(s.acquiredAt)}
                      {s.targetChannel ? ` • Target: ${s.targetChannel.name}` : ""}
                      {" • "}Fisik: <span className="text-slate-200">{SAMPLE_STATUS_LABELS[s.status] || s.status}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <p className="text-[10px] text-slate-400">Biaya + Ads</p>
                      <p className="font-mono font-bold text-rose-300 mt-0.5">
                        {formatIDR(s.metrics.totalCostIdr)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <p className="text-[10px] text-slate-400">Komisi + Preloved</p>
                      <p className="font-mono font-bold text-emerald-300 mt-0.5">
                        {formatIDR(s.metrics.totalReturnIdr)}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                      <p className="text-[10px] text-slate-400">Net Profit</p>
                      <p
                        className={`font-mono font-bold mt-0.5 ${
                          s.metrics.netProfitIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {formatIDR(s.metrics.netProfitIdr, { showSign: true })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCommForm({
                        ...commForm,
                        sampleProductId: s.id,
                        productName: s.name,
                        channelId: s.targetChannel?.id || "",
                      });
                      setCommModal(true);
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    + Catat Komisi Produk Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusModal(s);
                      setStatusForm({
                        status: s.status,
                        prelovedSaleAmountIdr: "",
                        walletId: wallets[0]?.id || "",
                      });
                    }}
                    className="text-xs text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800"
                  >
                    Ubah Status / Preloved
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#111827] border border-slate-800 divide-y divide-slate-800/80">
          {commissions.map((c) => (
            <div
              key={c.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                      c.affiliateAccount.networkType === "SHOPEE"
                        ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
                        : "bg-teal-500/15 text-teal-300 border-teal-500/30"
                    }`}
                  >
                    {AFFILIATE_NETWORK_LABELS[c.affiliateAccount.networkType] || c.affiliateAccount.accountName}
                  </span>
                  {c.subId && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-orange-300">
                      Sub-ID: {c.subId}
                    </span>
                  )}
                  {c.channel && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-sky-300">
                      {c.channel.name}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-500">{formatDateID(c.orderDate)}</span>
                </div>
                <p className="text-sm font-semibold text-white">{c.productName}</p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <div className="text-left sm:text-right">
                  <p className="text-sm font-bold font-mono text-emerald-400">
                    {formatIDR(c.validatedCommissionIdr || c.estimatedCommissionIdr)}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Est: {formatIDR(c.estimatedCommissionIdr)}
                  </p>
                </div>
                <select
                  value={c.status}
                  onChange={(e) => updateCommissionStatus(c.id, e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="ESTIMATED">Estimasi</option>
                  <option value="VALIDATED">Tervalidasi</option>
                  <option value="READY_TO_WITHDRAW">Siap Tarik</option>
                  <option value="PAID">Sudah Cair</option>
                  <option value="VOID">Retur / Batal</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Tambah Produk Sampel */}
      <Modal
        open={sampleModal}
        onClose={() => setSampleModal(false)}
        title="Tambah Produk Sampel Affiliate"
        subtitle="Mendukung Sampel Beli Sendiri (Shopee/TikTok) maupun Free Sample TikTok Shop"
      >
        <form onSubmit={createSample} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Marketplace</label>
              <select
                value={sampleForm.marketplace}
                onChange={(e) => setSampleForm({ ...sampleForm, marketplace: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="SHOPEE">Shopee</option>
                <option value="TIKTOK_SHOP">TikTok Shop</option>
                <option value="OTHER">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipe Perolehan</label>
              <select
                value={sampleForm.acquisitionType}
                onChange={(e) =>
                  setSampleForm({
                    ...sampleForm,
                    acquisitionType: e.target.value,
                    recordExpense: e.target.value === "PURCHASED",
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="PURCHASED">Beli Sendiri</option>
                <option value="FREE_SAMPLE">Free Sample (Gratis Seller)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Produk</label>
            <input
              type="text"
              required
              value={sampleForm.name}
              onChange={(e) => setSampleForm({ ...sampleForm, name: e.target.value })}
              placeholder="Contoh: Blender Portable USB / Lampu Sensor Gerak"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>

          {sampleForm.acquisitionType === "PURCHASED" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Harga Beli (IDR)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={sampleForm.purchaseCostIdr}
                  onChange={(e) =>
                    setSampleForm({ ...sampleForm, purchaseCostIdr: e.target.value })
                  }
                  placeholder="125000"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Ongkir (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={sampleForm.shippingCostIdr}
                  onChange={(e) =>
                    setSampleForm({ ...sampleForm, shippingCostIdr: e.target.value })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Channel Target Utama
              </label>
              <select
                value={sampleForm.targetChannelId}
                onChange={(e) => setSampleForm({ ...sampleForm, targetChannelId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">Lintas Platform</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tanggal Beli/Terima</label>
              <input
                type="date"
                value={sampleForm.acquiredAt}
                onChange={(e) => setSampleForm({ ...sampleForm, acquiredAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          {sampleForm.acquisitionType === "PURCHASED" && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sampleForm.recordExpense}
                  onChange={(e) =>
                    setSampleForm({ ...sampleForm, recordExpense: e.target.checked })
                  }
                  className="rounded bg-slate-800 border-slate-600 text-emerald-500"
                />
                Otomatis catat sebagai pengeluaran & potong saldo dompet
              </label>
              {sampleForm.recordExpense && (
                <select
                  value={sampleForm.walletId}
                  onChange={(e) => setSampleForm({ ...sampleForm, walletId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      Bayar dari: {w.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Produk Sampel"}
          </button>
        </form>
      </Modal>

      {/* Modal: Catat Komisi Shopee / TikTok */}
      <Modal
        open={commModal}
        onClose={() => setCommModal(false)}
        title="Catat Komisi Affiliate (Shopee / TikTok)"
        subtitle="Isi Sub-ID Shopee agar otomatis diatribusikan ke FB Pro / Fanspage / IG / YT"
      >
        <form onSubmit={createCommission} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Akun Affiliate</label>
            <select
              required
              value={commForm.affiliateAccountId}
              onChange={(e) => setCommForm({ ...commForm, affiliateAccountId: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              {affiliates.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.accountName} ({AFFILIATE_NETWORK_LABELS[a.networkType] || a.networkType})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Tautkan Produk Sampel (Opsional)
            </label>
            <select
              value={commForm.sampleProductId}
              onChange={(e) => {
                const chosen = samples.find((s) => s.id === e.target.value);
                setCommForm({
                  ...commForm,
                  sampleProductId: e.target.value,
                  productName: chosen ? chosen.name : commForm.productName,
                });
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            >
              <option value="">-- Tidak tertaut ke katalog sampel --</option>
              {samples.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Produk / Rekap</label>
            <input
              type="text"
              required
              value={commForm.productName}
              onChange={(e) => setCommForm({ ...commForm, productName: e.target.value })}
              placeholder="Nama produk atau rekap komisi mingguan"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Nominal Komisi (IDR)
              </label>
              <input
                type="number"
                required
                min={1}
                value={commForm.estimatedCommissionIdr}
                onChange={(e) =>
                  setCommForm({ ...commForm, estimatedCommissionIdr: e.target.value })
                }
                placeholder="185000"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Sub-ID Shopee (Opsional)
              </label>
              <input
                type="text"
                value={commForm.subId}
                onChange={(e) => setCommForm({ ...commForm, subId: e.target.value })}
                placeholder="fbpro / fp_rumah"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Channel (Auto jika pakai Sub-ID)
              </label>
              <select
                value={commForm.channelId}
                onChange={(e) => setCommForm({ ...commForm, channelId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">Otomatis dari Sub-ID / Umum</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Status Komisi</label>
              <select
                value={commForm.status}
                onChange={(e) => setCommForm({ ...commForm, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="ESTIMATED">Estimasi (Pesanan Baru)</option>
                <option value="VALIDATED">Tervalidasi (Selesai)</option>
                <option value="READY_TO_WITHDRAW">Siap Tarik (TikTok)</option>
                <option value="PAID">Sudah Cair</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Komisi Affiliate"}
          </button>
        </form>
      </Modal>

      {/* Modal: Ubah Status Fisik / Jual Preloved */}
      <Modal
        open={Boolean(statusModal)}
        onClose={() => setStatusModal(null)}
        title={`Status Barang: ${statusModal?.name || ""}`}
        subtitle="Jika dijual preloved, hasil penjualan otomatis menambah pemulihan biaya & saldo rekening"
      >
        <form onSubmit={updateSampleStatus} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Status Fisik</label>
            <select
              value={statusForm.status}
              onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              {Object.entries(SAMPLE_STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          {statusForm.status === "SOLD_PRELOVED" && (
            <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-3">
              <div>
                <label className="block text-xs font-medium text-emerald-300 mb-1">
                  Hasil Jual Preloved (IDR)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={statusForm.prelovedSaleAmountIdr}
                  onChange={(e) =>
                    setStatusForm({ ...statusForm, prelovedSaleAmountIdr: e.target.value })
                  }
                  placeholder="90000"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Masuk ke Rekening / Dompet
                </label>
                <select
                  value={statusForm.walletId}
                  onChange={(e) => setStatusForm({ ...statusForm, walletId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Menyimpan..." : "Simpan Status Barang"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
