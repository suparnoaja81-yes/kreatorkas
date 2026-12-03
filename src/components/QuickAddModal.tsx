"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatIDR } from "@/lib/money";
import { Camera, Loader2, ArrowRightLeft, Upload, CheckCircle2 } from "lucide-react";

interface WalletOption {
  id: string;
  name: string;
  currentBalance: number;
  walletType: string;
}

interface CategoryOption {
  id: string;
  name: string;
  type: string;
  group: string;
}

interface ChannelOption {
  id: string;
  name: string;
  platformType: string;
}

interface SampleOption {
  id: string;
  name: string;
}

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: "EXPENSE" | "INCOME" | "TRANSFER" | "OWNER";
  onSuccess?: () => void;
}

export function QuickAddModal({
  open,
  onClose,
  defaultTab = "EXPENSE",
  onSuccess,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<"EXPENSE" | "INCOME" | "TRANSFER" | "OWNER">(defaultTab);
  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [channels, setChannels] = useState<ChannelOption[]>([]);
  const [samples, setSamples] = useState<SampleOption[]>([]);

  const [walletId, setWalletId] = useState("");
  const [toWalletId, setToWalletId] = useState("");
  const [ownerType, setOwnerType] = useState<"CAPITAL_IN" | "OWNER_SALARY" | "OWNER_DRAW">("OWNER_DRAW");
  const [categoryId, setCategoryId] = useState("");
  const [channelId, setChannelId] = useState("");
  const [sampleProductId, setSampleProductId] = useState("");
  const [adPlatform, setAdPlatform] = useState("");
  const [amount, setAmount] = useState("");
  const [adminFee, setAdminFee] = useState("0");
  const [transactionDate, setTransactionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab, open]);

  useEffect(() => {
    if (!open) return;
    setError("");
    Promise.all([
      fetch("/api/wallets").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/channels").then((r) => r.json()),
      fetch("/api/samples").then((r) => r.json()),
    ])
      .then(([wRes, cRes, chRes, sRes]) => {
        const wList = wRes.wallets || [];
        setWallets(wList);
        if (wList.length > 0 && !walletId) setWalletId(wList[0].id);
        if (wList.length > 1 && !toWalletId) setToWalletId(wList[1].id);
        setCategories(cRes.categories || []);
        setChannels(chRes.channels || []);
        setSamples(sRes.samples || []);
      })
      .catch(() => setError("Gagal memuat data referensi."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const filteredCategories = categories.filter((c) =>
    tab === "INCOME" ? c.type === "INCOME" : c.type === "EXPENSE"
  );

  function applyPreset(preset: "SAMPLE" | "ADS" | "SAAS" | "OPEX") {
    const keywordMap = {
      SAMPLE: "Sampel",
      ADS: "Iklan",
      SAAS: "Software",
      OPEX: "Internet",
    };
    const match = categories.find(
      (c) => c.type === "EXPENSE" && c.name.toLowerCase().includes(keywordMap[preset].toLowerCase())
    );
    if (match) setCategoryId(match.id);
    if (preset === "ADS") {
      setAdPlatform("META_ADS");
      if (!description) setDescription("Boost Konten / Ads");
    } else if (preset === "SAMPLE") {
      setAdPlatform("");
      if (!description) setDescription("Beli Produk Sampel Affiliate");
    } else if (preset === "SAAS") {
      setAdPlatform("");
      if (!description) setDescription("Langganan Tools Konten / AI");
    } else {
      setAdPlatform("");
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal unggah struk");
        return;
      }
      setAttachmentUrl(data.url);
    } catch {
      setError("Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (tab === "TRANSFER") {
        const res = await fetch("/api/transactions/transfer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fromWalletId: walletId,
            toWalletId,
            amountIdr: Number(amount),
            adminFeeIdr: Number(adminFee || 0),
            transactionDate,
            notes,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal mencatat transfer");
          return;
        }
      } else {
        const txType = tab === "OWNER" ? ownerType : tab;
        const autoDesc =
          description.trim() ||
          (txType === "CAPITAL_IN"
            ? "Setoran Modal Bisnis"
            : txType === "OWNER_SALARY"
            ? "Gaji Pemilik Bulanan"
            : txType === "OWNER_DRAW"
            ? "Prive / Pengambilan Pribadi"
            : "Transaksi Bisnis");

        const res = await fetch("/api/transactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            walletId,
            type: txType,
            categoryId: tab === "OWNER" ? null : categoryId || null,
            channelId: tab === "OWNER" ? null : channelId || null,
            sampleProductId: tab === "EXPENSE" ? sampleProductId || null : null,
            originalAmount: Number(amount),
            originalCurrency: "IDR",
            exchangeRate: 1,
            transactionDate,
            description: autoDesc,
            notes,
            attachmentUrl: attachmentUrl || null,
            adPlatform: tab === "EXPENSE" && adPlatform ? adPlatform : null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal menyimpan transaksi");
          return;
        }
      }

      // Reset form & notify app
      setAmount("");
      setAdminFee("0");
      setDescription("");
      setNotes("");
      setAttachmentUrl("");
      setSampleProductId("");
      setAdPlatform("");
      window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
      onSuccess?.();
      onClose();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catat Transaksi Cepat"
      subtitle="Sinkron otomatis di HP & Laptop — saldo dompet langsung terbarui"
      maxWidthClass="max-w-lg"
    >
      {/* Mode Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-4">
        {[
          { key: "EXPENSE", label: "Keluar", active: "bg-rose-600 text-white" },
          { key: "INCOME", label: "Masuk", active: "bg-emerald-600 text-white" },
          { key: "TRANSFER", label: "Transfer", active: "bg-blue-600 text-white" },
          { key: "OWNER", label: "Modal/Prive", active: "bg-amber-600 text-white" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as typeof tab)}
            className={`py-2 px-1 text-xs font-semibold rounded-lg transition ${
              tab === item.key ? item.active : "text-slate-400 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "EXPENSE" && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {[
            { id: "SAMPLE", label: "Beli Sampel" },
            { id: "ADS", label: "Boost / Ads" },
            { id: "SAAS", label: "SaaS / AI" },
            { id: "OPEX", label: "Kuota / Ops" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id as "SAMPLE" | "ADS" | "SAAS" | "OPEX")}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition"
            >
              ⚡ {p.label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Nominal */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            Nominal (IDR)
          </label>
          <input
            type="number"
            inputMode="numeric"
            required
            min={1}
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Contoh: 150000"
            className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-700 text-lg font-bold font-mono text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
          />
          {Number(amount) > 0 && (
            <p className="text-[11px] text-emerald-400 mt-1 font-mono">
              {formatIDR(Number(amount))}
            </p>
          )}
        </div>

        {tab === "OWNER" && (
          <div className="grid grid-cols-3 gap-2">
            {[
              { key: "CAPITAL_IN", label: "Setoran Modal" },
              { key: "OWNER_SALARY", label: "Gaji Pemilik" },
              { key: "OWNER_DRAW", label: "Prive Pribadi" },
            ].map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setOwnerType(o.key as typeof ownerType)}
                className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                  ownerType === o.key
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-200"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        )}

        {/* Wallets */}
        {tab === "TRANSFER" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Dari Dompet (Asal)
              </label>
              <select
                required
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatIDR(w.currentBalance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Ke Dompet (Tujuan)
              </label>
              <select
                required
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatIDR(w.currentBalance)})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Biaya Admin Transfer / BI-FAST (IDR, opsional)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={adminFee}
                onChange={(e) => setAdminFee(e.target.value)}
                placeholder="0 atau 2500"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Rekening / Dompet
              </label>
              <select
                required
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatIDR(w.currentBalance)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        {tab === "TRANSFER" && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Tanggal Transfer
            </label>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
        )}

        {(tab === "EXPENSE" || tab === "INCOME") && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kategori
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">-- Pilih Kategori --</option>
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Channel / Platform (Opsional)
              </label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">Umum / Lintas Platform</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {tab === "EXPENSE" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tautkan Produk Sampel (Opsional)
              </label>
              <select
                value={sampleProductId}
                onChange={(e) => setSampleProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">Tidak ditautkan</option>
                {samples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Platform Iklan / Ads (Jika Biaya Ads)
              </label>
              <select
                value={adPlatform}
                onChange={(e) => setAdPlatform(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">Bukan Biaya Ads</option>
                <option value="META_ADS">Meta Ads (FB Pro / Fanspage / IG)</option>
                <option value="TIKTOK_ADS">TikTok Ads / Promote / GMV Max</option>
                <option value="SHOPEE_ADS">Shopee Ads</option>
                <option value="YT_ADS">YouTube Ads</option>
              </select>
            </div>
          </div>
        )}

        {tab !== "TRANSFER" && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Deskripsi
            </label>
            <input
              type="text"
              required={tab !== "OWNER"}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                tab === "EXPENSE"
                  ? "Contoh: Beli sampel tripod / Boost Reels FB Pro"
                  : tab === "INCOME"
                  ? "Contoh: Endorse Reels produk dapur"
                  : "Contoh: Ambil gaji pemilik bulan ini"
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            Catatan Tambahan (Opsional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nomor resi, detail kampanye, atau keterangan"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500"
          />
        </div>

        {/* Camera / Receipt Upload */}
        {tab !== "TRANSFER" && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Bukti Struk / Mutasi (Kamera HP atau File)
            </label>
            <div className="flex items-center gap-2">
              <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer transition">
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                ) : attachmentUrl ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-emerald-400" />
                    <Upload className="w-3.5 h-3.5 text-slate-400" />
                  </>
                )}
                <span>
                  {uploading
                    ? "Mengunggah..."
                    : attachmentUrl
                    ? "Lampiran tersimpan (klik untuk ganti)"
                    : "Foto Struk / Pilih File (JPG, PNG, PDF)"}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}

        <div className="pt-2 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="flex-[2] py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-semibold transition flex items-center justify-center gap-2"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : tab === "TRANSFER" ? (
              <ArrowRightLeft className="w-4 h-4" />
            ) : null}
            {tab === "TRANSFER" ? "Catat Transfer Dompet" : "Simpan Transaksi"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
