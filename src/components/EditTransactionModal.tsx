"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import { AttachmentKind, detectAttachmentKind, formatFileSize } from "@/lib/attachment";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { formatIDR } from "@/lib/money";
import {
  Camera,
  Loader2,
  Upload,
  CheckCircle2,
  Eye,
  Trash2,
  FileText,
  Image as ImageIcon,
  Save,
} from "lucide-react";

export interface EditableTransaction {
  id: string;
  type: string;
  originalAmount?: number;
  originalCurrency?: string;
  exchangeRate?: number;
  baseAmountIdr: number;
  transactionDate: string;
  description: string;
  notes: string | null;
  attachmentUrl: string | null;
  attachmentType?: AttachmentKind | null;
  adPlatform: string | null;
  wallet: { id: string; name: string };
  category: { id: string; name: string; color: string } | null;
  channel: { id: string; name: string } | null;
  sampleProduct: { id: string; name: string } | null;
}

interface WalletOption {
  id: string;
  name: string;
  currentBalance: number;
}

interface CategoryOption {
  id: string;
  name: string;
  type: string;
}

interface ChannelOption {
  id: string;
  name: string;
}

interface SampleOption {
  id: string;
  name: string;
}

interface EditTransactionModalProps {
  transaction: EditableTransaction | null;
  onClose: () => void;
  onSuccess?: () => void;
}

type EditTab = "EXPENSE" | "INCOME" | "OWNER";
type OwnerSubType = "CAPITAL_IN" | "OWNER_SALARY" | "OWNER_DRAW";
type AttachmentMode = "keep" | "replace" | "remove";

export function EditTransactionModal({
  transaction,
  onClose,
  onSuccess,
}: EditTransactionModalProps) {
  const open = Boolean(transaction);

  const [wallets, setWallets] = useState<WalletOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [channels, setChannels] = useState<ChannelOption[]>([]);
  const [samples, setSamples] = useState<SampleOption[]>([]);

  const [tab, setTab] = useState<EditTab>("EXPENSE");
  const [ownerType, setOwnerType] = useState<OwnerSubType>("OWNER_DRAW");
  const [walletId, setWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [channelId, setChannelId] = useState("");
  const [sampleProductId, setSampleProductId] = useState("");
  const [adPlatform, setAdPlatform] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  // Attachment state
  const [attachmentMode, setAttachmentMode] = useState<AttachmentMode>("keep");
  const [newAttachmentUrl, setNewAttachmentUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [attachmentKind, setAttachmentKind] = useState<AttachmentKind | null>(null);
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentSize, setAttachmentSize] = useState(0);
  const [attachmentMime, setAttachmentMime] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Populate form when transaction changes
  useEffect(() => {
    if (!transaction) return;

    setError("");
    if (
      transaction.type === "CAPITAL_IN" ||
      transaction.type === "OWNER_SALARY" ||
      transaction.type === "OWNER_DRAW"
    ) {
      setTab("OWNER");
      setOwnerType(transaction.type);
    } else if (transaction.type === "INCOME") {
      setTab("INCOME");
    } else {
      setTab("EXPENSE");
    }

    setWalletId(transaction.wallet.id);
    setCategoryId(transaction.category?.id || "");
    setChannelId(transaction.channel?.id || "");
    setSampleProductId(transaction.sampleProduct?.id || "");
    setAdPlatform(transaction.adPlatform || "");
    setAmount(String(Number(transaction.baseAmountIdr)));
    setTransactionDate(
      transaction.transactionDate
        ? new Date(transaction.transactionDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10)
    );
    setDescription(transaction.description || "");
    setNotes(transaction.notes || "");

    setAttachmentMode("keep");
    setNewAttachmentUrl("");
    setPreviewUrl(transaction.attachmentUrl || null);
    setAttachmentKind(
      transaction.attachmentType ||
        (transaction.attachmentUrl ? detectAttachmentKind(transaction.attachmentUrl) : null)
    );
    setAttachmentName(transaction.attachmentUrl ? "Bukti tersimpan" : "");
    setAttachmentSize(0);
    setAttachmentMime("");
    setPreviewOpen(false);
  }, [transaction]);

  // Load reference options
  useEffect(() => {
    if (!open) return;
    Promise.all([
      fetch("/api/wallets").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/channels").then((r) => r.json()),
      fetch("/api/samples").then((r) => r.json()),
    ])
      .then(([wRes, cRes, chRes, sRes]) => {
        setWallets(wRes.wallets || []);
        setCategories(cRes.categories || []);
        setChannels(chRes.channels || []);
        setSamples(sRes.samples || []);
      })
      .catch(() => setError("Gagal memuat data referensi."));
  }, [open]);

  const filteredCategories = categories.filter((c) =>
    tab === "INCOME" ? c.type === "INCOME" : c.type === "EXPENSE"
  );

  function handleRemoveAttachment() {
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setAttachmentMode("remove");
    setNewAttachmentUrl("");
    setPreviewUrl(null);
    setAttachmentKind(null);
    setAttachmentName("");
    setAttachmentSize(0);
    setAttachmentMime("");
    setPreviewOpen(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0];
    e.target.value = "";
    if (!selectedFile) return;

    setUploading(true);
    setError("");

    const prevPreview = previewUrl;
    const prevMode = attachmentMode;
    const prevKind = attachmentKind;
    const prevName = attachmentName;
    const prevSize = attachmentSize;
    const prevMime = attachmentMime;

    let localPreview: string | null = null;
    try {
      const fileToUpload = await compressImageIfNeeded(selectedFile);
      localPreview = URL.createObjectURL(fileToUpload);
      setPreviewUrl(localPreview);
      setAttachmentKind(detectAttachmentKind(localPreview, fileToUpload.type));
      setAttachmentName(fileToUpload.name);
      setAttachmentSize(fileToUpload.size);
      setAttachmentMime(fileToUpload.type);

      const fd = new FormData();
      fd.append("file", fileToUpload);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        if (localPreview) URL.revokeObjectURL(localPreview);
        setPreviewUrl(prevPreview);
        setAttachmentMode(prevMode);
        setAttachmentKind(prevKind);
        setAttachmentName(prevName);
        setAttachmentSize(prevSize);
        setAttachmentMime(prevMime);
        setError(data.error || "Gagal unggah bukti transaksi");
        return;
      }

      if (prevPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(prevPreview);
      }
      setAttachmentMode("replace");
      setNewAttachmentUrl(data.url);
      setAttachmentName(data.name || fileToUpload.name);
      setAttachmentSize(data.size || fileToUpload.size);
      setAttachmentMime(data.mimeType || fileToUpload.type);
      setAttachmentKind(detectAttachmentKind(data.url, data.mimeType || fileToUpload.type));
    } catch {
      if (localPreview) URL.revokeObjectURL(localPreview);
      setPreviewUrl(prevPreview);
      setAttachmentMode(prevMode);
      setAttachmentKind(prevKind);
      setAttachmentName(prevName);
      setAttachmentSize(prevSize);
      setAttachmentMime(prevMime);
      setError("Gagal mengunggah file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!transaction) return;

    setError("");
    setSaving(true);
    try {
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

      const payload: Record<string, unknown> = {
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
        adPlatform: tab === "EXPENSE" && adPlatform ? adPlatform : null,
      };

      if (attachmentMode === "replace") {
        payload.attachmentUrl = newAttachmentUrl;
      } else if (attachmentMode === "remove") {
        payload.attachmentUrl = null;
      }

      const res = await fetch(`/api/transactions/${transaction.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan perubahan transaksi");
        return;
      }

      window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
      onSuccess?.();
      onClose();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  const effectiveKind =
    attachmentKind || detectAttachmentKind(previewUrl, attachmentMime);

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Edit Transaksi"
        subtitle="Perubahan nominal, tipe, atau dompet akan otomatis menyesuaikan saldo rekening"
        maxWidthClass="max-w-lg"
      >
        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-4">
          {[
            { key: "EXPENSE", label: "Keluar", active: "bg-rose-600 text-white" },
            { key: "INCOME", label: "Masuk", active: "bg-emerald-600 text-white" },
            { key: "OWNER", label: "Modal/Prive", active: "bg-amber-600 text-white" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                const nextTab = item.key as EditTab;
                setTab(nextTab);
                if (nextTab !== tab) {
                  setCategoryId("");
                }
              }}
              className={`py-2 px-1 text-xs font-semibold rounded-lg transition ${
                tab === item.key ? item.active : "text-slate-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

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
                  onClick={() => setOwnerType(o.key as OwnerSubType)}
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

          {/* Wallet & Date */}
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
                {transaction &&
                  !wallets.some((w) => w.id === transaction.wallet.id) && (
                    <option value={transaction.wallet.id}>
                      {transaction.wallet.name}
                    </option>
                  )}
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

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Deskripsi
            </label>
            <input
              type="text"
              required={tab !== "OWNER"}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi transaksi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Notes */}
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

          {/* Receipt Upload + Preview */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-slate-300">
              Bukti Struk / Mutasi (JPG, PNG, WebP, atau PDF)
            </label>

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

            {!previewUrl ? (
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
                {effectiveKind === "image" ? (
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="relative group w-full bg-slate-950/90 flex items-center justify-center overflow-hidden border-b border-slate-800 max-h-52 cursor-pointer"
                    title="Klik untuk memperbesar dan cek bukti"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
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

                <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <div className="min-w-0 flex items-center gap-1.5 text-[11px] text-slate-300">
                      {effectiveKind === "image" ? (
                        <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate max-w-[160px] sm:max-w-[200px]">
                        {attachmentName || "Bukti tersimpan"}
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
                      onClick={handleRemoveAttachment}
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
              ) : (
                <Save className="w-4 h-4" />
              )}
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>

      <AttachmentPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        url={previewUrl}
        title={description ? `Bukti: ${description}` : "Preview Bukti Transaksi"}
        fileName={attachmentName || undefined}
        mimeType={attachmentMime || undefined}
        kind={effectiveKind}
      />
    </>
  );
}
