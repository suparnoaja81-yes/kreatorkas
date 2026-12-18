"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import { detectAttachmentKind, formatFileSize } from "@/lib/attachment";
import { formatIDR } from "@/lib/money";
import {
  Camera,
  Loader2,
  ArrowRightLeft,
  Upload,
  CheckCircle2,
  Eye,
  Trash2,
  FileText,
  Image as ImageIcon,
} from "lucide-react";

async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") {
    return file;
  }
  // Skip compression for already small images (< 700 KB)
  if (file.size <= 700 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, "");
            resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.82
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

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
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentSize, setAttachmentSize] = useState<number>(0);
  const [attachmentMime, setAttachmentMime] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (attachmentPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(attachmentPreviewUrl);
      }
    };
  }, [attachmentPreviewUrl]);

  function clearAttachment() {
    if (attachmentPreviewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(attachmentPreviewUrl);
    }
    setAttachmentUrl("");
    setAttachmentPreviewUrl(null);
    setAttachmentName("");
    setAttachmentSize(0);
    setAttachmentMime("");
    setPreviewOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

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
    const selectedFile = e.target.files?.[0];
    // Reset input value so picking the same file again still triggers onChange
    e.target.value = "";
    if (!selectedFile) return;

    setUploading(true);
    setError("");

    let localPreview: string | null = null;
    try {
      const fileToUpload = await compressImageIfNeeded(selectedFile);

      // Show immediate local preview right away while uploading
      if (attachmentPreviewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(attachmentPreviewUrl);
      }
      localPreview = URL.createObjectURL(fileToUpload);
      setAttachmentPreviewUrl(localPreview);
      setAttachmentName(fileToUpload.name);
      setAttachmentSize(fileToUpload.size);
      setAttachmentMime(fileToUpload.type);

      const fd = new FormData();
      fd.append("file", fileToUpload);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        if (localPreview) URL.revokeObjectURL(localPreview);
        setAttachmentPreviewUrl(null);
        setAttachmentUrl("");
        setAttachmentName("");
        setAttachmentSize(0);
        setAttachmentMime("");
        setError(data.error || "Gagal unggah struk");
        return;
      }

      setAttachmentUrl(data.url);
      setAttachmentName(data.name || fileToUpload.name);
      setAttachmentSize(data.size || fileToUpload.size);
      setAttachmentMime(data.mimeType || fileToUpload.type);
    } catch {
      if (localPreview) URL.revokeObjectURL(localPreview);
      setAttachmentPreviewUrl(null);
      setAttachmentUrl("");
      setAttachmentName("");
      setAttachmentSize(0);
      setAttachmentMime("");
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
      clearAttachment();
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
    <>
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

        {/* Camera / Receipt Upload + Live Preview */}
        {tab !== "TRANSFER" && (
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-300">
              Bukti Struk / Mutasi (JPG, PNG, WebP, atau PDF)
            </label>

            {/* Hidden file inputs: 1 for general file/gallery picker, 1 for direct mobile camera */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />

            {!attachmentPreviewUrl && !attachmentUrl ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="sm:col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer transition disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  ) : (
                    <Upload className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>{uploading ? "Mengunggah..." : "Pilih File (JPG, PNG, PDF)"}</span>
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer transition disabled:opacity-60"
                >
                  <Camera className="w-4 h-4 text-sky-400" />
                  <span>Foto Kamera</span>
                </button>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 overflow-hidden">
                {/* Inline Visual Preview */}
                {detectAttachmentKind(
                  attachmentPreviewUrl || attachmentUrl,
                  attachmentMime
                ) === "image" ? (
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="relative group w-full bg-slate-950/90 flex items-center justify-center overflow-hidden border-b border-slate-800 max-h-52 cursor-pointer"
                    title="Klik untuk memperbesar dan cek bukti"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={attachmentPreviewUrl || attachmentUrl}
                      alt={attachmentName || "Preview Bukti Transaksi"}
                      className="max-h-52 w-full object-contain"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shadow-lg">
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        Perbesar &amp; Cek Bukti
                      </span>
                    </div>
                    {uploading && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-2 text-xs text-white font-medium">
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                        Mengunggah...
                      </div>
                    )}
                  </button>
                ) : (
                  <div className="p-3 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-rose-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {attachmentName || "Dokumen Lampiran.pdf"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Dokumen PDF {attachmentSize ? `• ${formatFileSize(attachmentSize)}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Preview PDF
                    </button>
                  </div>
                )}

                {/* File info & action bar */}
                <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <div className="min-w-0 flex items-center gap-1.5 text-[11px] text-slate-300">
                      {detectAttachmentKind(
                        attachmentPreviewUrl || attachmentUrl,
                        attachmentMime
                      ) === "image" ? (
                        <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate max-w-[160px] sm:max-w-[200px]">
                        {attachmentName || "Lampiran siap"}
                      </span>
                      {attachmentSize > 0 && (
                        <span className="text-slate-500 shrink-0">
                          ({formatFileSize(attachmentSize)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[11px] font-medium inline-flex items-center gap-1 transition"
                    >
                      <Eye className="w-3 h-3" />
                      Cek
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition disabled:opacity-60"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={clearAttachment}
                      className="p-1 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition disabled:opacity-60"
                      title="Hapus Lampiran"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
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

    <AttachmentPreviewModal
      open={previewOpen}
      onClose={() => setPreviewOpen(false)}
      url={attachmentPreviewUrl || attachmentUrl || null}
      title="Preview Bukti Transaksi (Belum Disimpan)"
      fileName={attachmentName || undefined}
      mimeType={attachmentMime || undefined}
    />
    </>
  );
}
