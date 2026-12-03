"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { PAYOUT_SOURCE_META, PAYOUT_STATUS_META } from "@/lib/constants";
import { formatCurrency, formatDateID, formatIDR, formatUSD } from "@/lib/money";
import {
  Landmark,
  Plus,
  CheckCircle2,
  ArrowDownToLine,
  Loader2,
  AlertTriangle,
  CalendarClock,
} from "lucide-react";

interface PayoutItem {
  id: string;
  sourceType: string;
  title: string;
  grossAmount: number;
  currency: string;
  estimatedFxRate: number;
  estimatedIdr: number;
  status: string;
  expectedPayoutDate: string | null;
  settledAllocatedIdr: number | null;
  notes: string | null;
  channel: { id: string; name: string } | null;
  payoutAccount: {
    id: string;
    name: string;
    defaultTaxRate: number;
    destinationWallet: { id: string; name: string } | null;
  } | null;
  affiliateAccount: {
    id: string;
    accountName: string;
    networkType: string;
    defaultTaxRate: number;
    primaryBankWallet: { id: string; name: string } | null;
    fallbackEwallet: { id: string; name: string } | null;
  } | null;
  settlement: {
    id: string;
    settledAt: string;
    netReceivedIdr: number;
    wallet: { name: string };
  } | null;
}

interface ThresholdItem {
  id: string;
  name: string;
  provider: string;
  currency: string;
  minThreshold: number;
  defaultTaxRate: number;
  destinationWalletName: string;
  accumulated: number;
  percent: number;
  isReady: boolean;
  channelNames: string[];
}

interface SettlementHistoryItem {
  id: string;
  settledAt: string;
  totalGrossOriginal: number;
  currency: string;
  taxWithheldOriginal: number;
  taxWithheldIdr: number;
  bankWireFeeIdr: number;
  netReceivedIdr: number;
  effectiveFxRate: number;
  fxGainLossIdr: number;
  bankReferenceNo: string | null;
  wallet: { name: string };
  platformPayouts: { id: string; title: string; settledAllocatedIdr: number | null }[];
}

export default function PayoutPage() {
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [thresholds, setThresholds] = useState<ThresholdItem[]>([]);
  const [settlements, setSettlements] = useState<SettlementHistoryItem[]>([]);
  const [wallets, setWallets] = useState<{ id: string; name: string; walletType: string }[]>([]);
  const [channels, setChannels] = useState<{ id: string; name: string; payoutAccount?: { id: string } | null }[]>([]);
  const [payoutAccounts, setPayoutAccounts] = useState<{ id: string; name: string; currency: string }[]>([]);
  const [affiliates, setAffiliates] = useState<{ id: string; accountName: string; networkType: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("PENDING_ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const [createForm, setCreateForm] = useState({
    sourceType: "META_MK",
    title: "",
    payoutAccountId: "",
    channelId: "",
    affiliateAccountId: "",
    earningPeriodStart: monthStart,
    earningPeriodEnd: today,
    grossAmount: "",
    currency: "USD",
    estimatedFxRate: "16000",
    status: "ESTIMATED",
    expectedPayoutDate: "",
    notes: "",
  });

  const [settleForm, setSettleForm] = useState({
    walletId: "",
    settledAt: today,
    taxWithheldOriginal: "0",
    bankWireFeeIdr: "0",
    netReceivedIdr: "",
    bankReferenceNo: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, wRes, cRes, paRes, aRes] = await Promise.all([
        fetch("/api/payouts").then((r) => r.json()),
        fetch("/api/wallets").then((r) => r.json()),
        fetch("/api/channels").then((r) => r.json()),
        fetch("/api/payout-accounts").then((r) => r.json()),
        fetch("/api/affiliates").then((r) => r.json()),
      ]);
      setPayouts(pRes.payouts || []);
      setThresholds(pRes.thresholdProgress || []);
      setSettlements(pRes.settlements || []);
      setWallets(wRes.wallets || []);
      setChannels(cRes.channels || []);
      setPayoutAccounts(paRes.payoutAccounts || []);
      setAffiliates(aRes.affiliates || []);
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

  const filteredPayouts = payouts.filter((p) => {
    if (statusFilter === "PENDING_ALL") {
      return p.status !== "PAID" && p.status !== "VOID";
    }
    if (statusFilter === "ALL") return true;
    return p.status === statusFilter;
  });

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function openSettleModalFor(ids: string[]) {
    const items = payouts.filter((p) => ids.includes(p.id));
    if (items.length === 0) return;
    const currencies = new Set(items.map((i) => i.currency));
    if (currencies.size > 1) {
      setError("Pilih payout dengan mata uang yang sama (semua USD atau semua IDR).");
      return;
    }

    setError("");
    setSelectedIds(ids);

    const first = items[0];
    const totalGross = items.reduce((s, i) => s + Number(i.grossAmount), 0);
    const defaultTaxRate =
      first.payoutAccount?.defaultTaxRate ??
      first.affiliateAccount?.defaultTaxRate ??
      (first.currency === "USD" ? 10 : 0);

    const taxOrig = Number(((totalGross * defaultTaxRate) / 100).toFixed(2));
    const defaultWire = first.currency === "USD" ? 150000 : 0;
    const estNetIdr =
      first.currency === "USD"
        ? Math.max(0, Math.round((totalGross - taxOrig) * first.estimatedFxRate - defaultWire))
        : Math.max(0, Math.round(totalGross - taxOrig));

    const defaultWallet =
      first.payoutAccount?.destinationWallet?.id ||
      first.affiliateAccount?.primaryBankWallet?.id ||
      wallets.find((w) => w.walletType === "BANK_LOCAL")?.id ||
      wallets[0]?.id ||
      "";

    setSettleForm({
      walletId: defaultWallet,
      settledAt: today,
      taxWithheldOriginal: String(taxOrig),
      bankWireFeeIdr: String(defaultWire),
      netReceivedIdr: String(estNetIdr),
      bankReferenceNo: "",
      notes: "",
    });
    setSettleOpen(true);
  }

  async function handleCreatePayout(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createForm,
          grossAmount: Number(createForm.grossAmount),
          estimatedFxRate: createForm.currency === "USD" ? Number(createForm.estimatedFxRate) : 1,
          payoutAccountId: createForm.payoutAccountId || null,
          channelId: createForm.channelId || null,
          affiliateAccountId: createForm.affiliateAccountId || null,
          expectedPayoutDate: createForm.expectedPayoutDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan payout");
        return;
      }
      setCreateOpen(false);
      setCreateForm({
        ...createForm,
        title: "",
        grossAmount: "",
        notes: "",
      });
      loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleSettleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/payouts/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payoutIds: selectedIds,
          walletId: settleForm.walletId,
          settledAt: settleForm.settledAt,
          taxWithheldOriginal: Number(settleForm.taxWithheldOriginal || 0),
          bankWireFeeIdr: Number(settleForm.bankWireFeeIdr || 0),
          netReceivedIdr: Number(settleForm.netReceivedIdr),
          bankReferenceNo: settleForm.bankReferenceNo || null,
          notes: settleForm.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mencairkan payout");
        return;
      }
      setSettleOpen(false);
      setSelectedIds([]);
      window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
      loadData();
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(id: string, status: string) {
    await fetch(`/api/payouts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  }

  const selectedPayoutItems = payouts.filter((p) => selectedIds.includes(p.id));
  const settleCurrency = selectedPayoutItems[0]?.currency || "IDR";
  const settleTotalGross = selectedPayoutItems.reduce((s, p) => s + Number(p.grossAmount), 0);
  const settleNetAfterTaxOrig = settleTotalGross - Number(settleForm.taxWithheldOriginal || 0);
  const previewEffectiveFx =
    settleCurrency === "USD" && settleNetAfterTaxOrig > 0
      ? (Number(settleForm.netReceivedIdr || 0) + Number(settleForm.bankWireFeeIdr || 0)) /
        settleNetAfterTaxOrig
      : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Payout & Piutang Bank Lokal</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Pantau saldo mengendap FB Pro MK, Fanspage, Shopee Affiliate & TikTok Affiliate hingga cair ke Bank Lokal
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => openSettleModalFor(selectedIds)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-lg"
            >
              <ArrowDownToLine className="w-4 h-4" />
              Cairkan {selectedIds.length} Item ke Bank Lokal
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setError("");
              setCreateOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Catat Estimasi Payout
          </button>
        </div>
      </div>

      {error && !createOpen && !settleOpen && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Progress Threshold Cards (Meta / AdSense) */}
      {thresholds.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {thresholds.map((th) => (
            <div
              key={th.id}
              className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                    Progres Threshold {th.provider}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">{th.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    Tujuan: {th.destinationWalletName} • Channel: {th.channelNames.join(", ") || "-"}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    th.isReady
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {th.isReady ? "Tembus Threshold!" : `${th.percent}%`}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    th.isReady ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                  style={{ width: `${th.percent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs font-mono">
                <span className="text-white font-semibold">
                  Terkumpul: {formatCurrency(th.accumulated, th.currency)}
                </span>
                <span className="text-slate-400">
                  Min. Bank Lokal: {formatCurrency(th.minThreshold, th.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: "PENDING_ALL", label: "Belum Cair (Aktif)" },
          { key: "READY_TO_WITHDRAW", label: "Siap Tarik TikTok" },
          { key: "SCHEDULED", label: "Dijadwalkan Cair" },
          { key: "PAID", label: "Sudah Cair ke Bank" },
          { key: "ALL", label: "Semua Status" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
              statusFilter === tab.key
                ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Payout List */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : filteredPayouts.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
          Tidak ada data payout pada filter ini.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPayouts.map((p) => {
            const stMeta = PAYOUT_STATUS_META[p.status] || PAYOUT_STATUS_META.ESTIMATED;
            const srcMeta = PAYOUT_SOURCE_META[p.sourceType] || PAYOUT_SOURCE_META.OTHER;
            const canSettle = p.status !== "PAID" && p.status !== "VOID";
            const checked = selectedIds.includes(p.id);

            return (
              <div
                key={p.id}
                className={`p-4 rounded-2xl bg-[#111827] border transition flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  checked ? "border-blue-500/60 bg-blue-950/15" : "border-slate-800"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {canSettle && (
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(p.id)}
                      className="mt-1 w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-500 cursor-pointer"
                      title="Centang untuk gabung Split Settlement ke Bank Lokal"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${stMeta.badgeClass}`}
                      >
                        {stMeta.label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-300">
                        {srcMeta.label}
                      </span>
                      {p.channel && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] text-sky-300">
                          {p.channel.name}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-white">{p.title}</h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      {p.expectedPayoutDate && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <CalendarClock className="w-3.5 h-3.5" />
                          Est. Cair: {formatDateID(p.expectedPayoutDate)}
                        </span>
                      )}
                      {p.settlement && (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Masuk {p.settlement.wallet.name} ({formatDateID(p.settlement.settledAt)})
                        </span>
                      )}
                      {p.notes && <span className="text-slate-500">{p.notes}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-base font-bold font-mono tabular-nums text-white">
                      {formatCurrency(p.grossAmount, p.currency)}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {p.status === "PAID" && p.settledAllocatedIdr
                        ? `Cair: ${formatIDR(p.settledAllocatedIdr)}`
                        : p.currency === "USD"
                        ? `Est: ${formatIDR(p.estimatedIdr)}`
                        : "IDR"}
                    </p>
                  </div>

                  {canSettle && (
                    <div className="flex items-center gap-2">
                      <select
                        value={p.status}
                        onChange={(e) => changeStatus(p.id, e.target.value)}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-200"
                      >
                        <option value="ESTIMATED">Estimasi</option>
                        <option value="PENDING_THRESHOLD">Tunggu Threshold</option>
                        <option value="READY_TO_WITHDRAW">Siap Tarik</option>
                        <option value="SCHEDULED">Dijadwalkan</option>
                        <option value="ON_HOLD">On Hold</option>
                        <option value="VOID">Batal/Hangus</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => openSettleModalFor([p.id])}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Landmark className="w-3.5 h-3.5" />
                        Cairkan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Riwayat Settlement Bank Lokal */}
      {settlements.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-sm font-semibold text-slate-200">
            Riwayat Pencairan Masuk Bank Lokal ({settlements.length})
          </h2>
          <div className="rounded-2xl bg-[#111827] border border-slate-800 divide-y divide-slate-800/80">
            {settlements.map((s) => (
              <div
                key={s.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-white">
                    {s.wallet.name} • {formatDateID(s.settledAt)}
                  </p>
                  <p className="text-slate-400">
                    Gross: <span className="font-mono text-slate-200">{formatCurrency(s.totalGrossOriginal, s.currency)}</span>
                    {" • "}Pajak Potong: <span className="font-mono text-amber-300">{formatIDR(s.taxWithheldIdr)}</span>
                    {" • "}Biaya Bank: <span className="font-mono text-rose-300">{formatIDR(s.bankWireFeeIdr)}</span>
                    {s.currency === "USD" && (
                      <>
                        {" • "}Kurs Efektif: <span className="font-mono text-sky-300">{formatIDR(s.effectiveFxRate)}</span>
                      </>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Sumber: {s.platformPayouts.map((pp) => pp.title).join(" + ")}
                  </p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-base font-bold font-mono text-emerald-400">
                    +{formatIDR(s.netReceivedIdr)}
                  </p>
                  {s.currency === "USD" && (
                    <p
                      className={`text-[11px] font-mono ${
                        s.fxGainLossIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      Selisih Kurs: {formatIDR(s.fxGainLossIdr, { showSign: true })}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal: Catat Estimasi Payout Baru */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Catat Estimasi Pendapatan / Piutang Payout"
        subtitle="Catat saldo berjalan FB Pro MK, Fanspage, Shopee Affiliate, TikTok Affiliate, atau AdSense"
      >
        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}
        <form onSubmit={handleCreatePayout} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Sumber Payout</label>
              <select
                value={createForm.sourceType}
                onChange={(e) => {
                  const val = e.target.value;
                  const isUsd = val === "META_MK" || val === "YOUTUBE_ADSENSE";
                  setCreateForm({
                    ...createForm,
                    sourceType: val,
                    currency: isUsd ? "USD" : "IDR",
                    status: val === "TIKTOK_AFFILIATE" ? "READY_TO_WITHDRAW" : "ESTIMATED",
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                {Object.entries(PAYOUT_SOURCE_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Mata Uang</label>
              <select
                value={createForm.currency}
                onChange={(e) => setCreateForm({ ...createForm, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="USD">USD ($)</option>
                <option value="IDR">IDR (Rp)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Judul / Periode</label>
            <input
              type="text"
              required
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              placeholder="Contoh: MK FB Pro Desember / Komisi Shopee Minggu 1"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Nominal Bruto ({createForm.currency})
              </label>
              <input
                type="number"
                required
                step="any"
                min={0.01}
                value={createForm.grossAmount}
                onChange={(e) => setCreateForm({ ...createForm, grossAmount: e.target.value })}
                placeholder={createForm.currency === "USD" ? "125.50" : "750000"}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono font-bold text-white"
              />
            </div>
            {createForm.currency === "USD" ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Kurs Acuan (IDR/USD)
                </label>
                <input
                  type="number"
                  required
                  value={createForm.estimatedFxRate}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, estimatedFxRate: e.target.value })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Status Awal</label>
                <select
                  value={createForm.status}
                  onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="ESTIMATED">Estimasi Berjalan</option>
                  <option value="READY_TO_WITHDRAW">Siap Tarik (TikTok)</option>
                  <option value="SCHEDULED">Dijadwalkan Cair</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Channel Sumber</label>
              <select
                value={createForm.channelId}
                onChange={(e) => {
                  const ch = channels.find((c) => c.id === e.target.value);
                  setCreateForm({
                    ...createForm,
                    channelId: e.target.value,
                    payoutAccountId: ch?.payoutAccount?.id || createForm.payoutAccountId,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">-- Opsional --</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
            {createForm.sourceType === "META_MK" || createForm.sourceType === "YOUTUBE_ADSENSE" ? (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Akun Payout (Threshold)
                </label>
                <select
                  value={createForm.payoutAccountId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, payoutAccountId: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="">-- Pilih Akun Payout --</option>
                  {payoutAccounts.map((pa) => (
                    <option key={pa.id} value={pa.id}>
                      {pa.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Akun Affiliate
                </label>
                <select
                  value={createForm.affiliateAccountId}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, affiliateAccountId: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                >
                  <option value="">-- Pilih Akun Affiliate --</option>
                  {affiliates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Estimasi Tanggal Cair ke Bank Lokal (Opsional)
            </label>
            <input
              type="date"
              value={createForm.expectedPayoutDate}
              onChange={(e) =>
                setCreateForm({ ...createForm, expectedPayoutDate: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Estimasi Payout"}
          </button>
        </form>
      </Modal>

      {/* Modal: Pencairan ke Bank Lokal (Local Bank Settlement + Split Settlement) */}
      <Modal
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        title="Cairkan Payout ke Rekening Bank Lokal"
        subtitle={
          selectedPayoutItems.length > 1
            ? `Split Settlement: 1 transfer bank otomatis dibagi ke ${selectedPayoutItems.length} sumber`
            : "Rekonsiliasi sesuai angka riil masuk mutasi m-Banking"
        }
      >
        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <div className="mb-4 p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
          <p className="font-semibold text-slate-300">Item yang Dicairkan:</p>
          {selectedPayoutItems.map((item) => (
            <div key={item.id} className="flex justify-between text-slate-400">
              <span className="truncate pr-2">{item.title}</span>
              <span className="font-mono text-white shrink-0">
                {formatCurrency(item.grossAmount, item.currency)}
              </span>
            </div>
          ))}
          <div className="pt-1.5 border-t border-slate-800 flex justify-between font-semibold text-white">
            <span>Total Bruto</span>
            <span className="font-mono">
              {formatCurrency(settleTotalGross, settleCurrency)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSettleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Rekening Bank Lokal / Dompet Tujuan
              </label>
              <select
                required
                value={settleForm.walletId}
                onChange={(e) => setSettleForm({ ...settleForm, walletId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tanggal Masuk Rekening
              </label>
              <input
                type="date"
                required
                value={settleForm.settledAt}
                onChange={(e) => setSettleForm({ ...settleForm, settledAt: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Potongan Pajak ({settleCurrency})
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={settleForm.taxWithheldOriginal}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, taxWithheldOriginal: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
              <p className="text-[10px] text-slate-500 mt-0.5">
                W-8BEN Meta / PPh 21 Shopee — otomatis masuk Arsip Pajak
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Biaya Wire / Admin Bank (IDR)
              </label>
              <input
                type="number"
                min={0}
                value={settleForm.bankWireFeeIdr}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, bankWireFeeIdr: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-emerald-300 mb-1">
              Nominal IDR Bersih Masuk Mutasi Rekening (Wajib Cocok m-Banking)
            </label>
            <input
              type="number"
              required
              min={1}
              value={settleForm.netReceivedIdr}
              onChange={(e) =>
                setSettleForm({ ...settleForm, netReceivedIdr: e.target.value })
              }
              className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-emerald-500/50 text-lg font-mono font-bold text-emerald-400"
            />
            {settleCurrency === "USD" && Number(settleForm.netReceivedIdr) > 0 && (
              <p className="text-[11px] text-sky-300 mt-1 font-mono">
                Kurs Efektif Bank Lokal: {formatIDR(previewEffectiveFx)} / USD
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              No. Referensi Mutasi Bank (Opsional)
            </label>
            <input
              type="text"
              value={settleForm.bankReferenceNo}
              onChange={(e) =>
                setSettleForm({ ...settleForm, bankReferenceNo: e.target.value })
              }
              placeholder="Contoh: WIRE-BCA-202612"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Konfirmasi Dana Masuk Bank Lokal
          </button>
        </form>
      </Modal>
    </div>
  );
}
