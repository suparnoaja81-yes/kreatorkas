"use client";

import { useCallback, useEffect, useState } from "react";
import { QuickAddModal } from "@/components/QuickAddModal";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { AttachmentPreviewModal } from "@/components/AttachmentPreviewModal";
import { Modal } from "@/components/ui/Modal";
import { AttachmentKind } from "@/lib/attachment";
import { TRANSACTION_TYPE_META } from "@/lib/constants";
import { formatDateID, formatIDR } from "@/lib/money";
import {
  Plus,
  Search,
  Paperclip,
  Ban,
  ArrowRightLeft,
  Loader2,
  Megaphone,
  Eye,
  Pencil,
} from "lucide-react";

interface TxItem {
  id: string;
  type: string;
  transferPairId?: string | null;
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
  isVoid: boolean;
  voidReason: string | null;
  wallet: { id: string; name: string };
  category: { id: string; name: string; color: string } | null;
  channel: { id: string; name: string } | null;
  sampleProduct: { id: string; name: string } | null;
  settlement: { id: string } | null;
}

export default function TransaksiPage() {
  const [transactions, setTransactions] = useState<TxItem[]>([]);
  const [wallets, setWallets] = useState<{ id: string; name: string }[]>([]);
  const [channels, setChannels] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [walletFilter, setWalletFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickTab, setQuickTab] = useState<"EXPENSE" | "INCOME" | "TRANSFER" | "OWNER">("EXPENSE");
  const [voidTarget, setVoidTarget] = useState<TxItem | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voiding, setVoiding] = useState(false);
  const [editTarget, setEditTarget] = useState<TxItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<TxItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "ALL") params.set("type", typeFilter);
      if (walletFilter !== "ALL") params.set("walletId", walletFilter);
      if (channelFilter !== "ALL") params.set("channelId", channelFilter);
      if (search.trim()) params.set("search", search.trim());

      const [txRes, wRes, cRes] = await Promise.all([
        fetch(`/api/transactions?${params.toString()}`).then((r) => r.json()),
        fetch("/api/wallets").then((r) => r.json()),
        fetch("/api/channels").then((r) => r.json()),
      ]);
      setTransactions(txRes.transactions || []);
      setWallets(wRes.wallets || []);
      setChannels(cRes.channels || []);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, walletFilter, channelFilter, search]);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("kreatorkas:refresh", handler);
    return () => window.removeEventListener("kreatorkas:refresh", handler);
  }, [loadData]);

  async function confirmVoid(e: React.FormEvent) {
    e.preventDefault();
    if (!voidTarget) return;
    setVoiding(true);
    try {
      const res = await fetch(`/api/transactions/${voidTarget.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: voidReason || "Salah input" }),
      });
      if (res.ok) {
        setVoidTarget(null);
        setVoidReason("");
        loadData();
      }
    } finally {
      setVoiding(false);
    }
  }

  const totalIn = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + Number(t.baseAmountIdr), 0);
  const totalOut = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + Number(t.baseAmountIdr), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Buku Kas & Transaksi</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Seluruh arus kas riil di Bank Lokal, ShopeePay, biaya sampel, ads, transfer internal, modal & prive
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setQuickTab("TRANSFER");
              setQuickOpen(true);
            }}
            className="px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Transfer
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickTab("EXPENSE");
              setQuickOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Catat Transaksi
          </button>
        </div>
      </div>

      {/* Quick Totals */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-slate-400">Kas Masuk (Terfilter)</p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
            +{formatIDR(totalIn)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-slate-400">Kas Keluar (Terfilter)</p>
          <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-rose-400 mt-0.5">
            -{formatIDR(totalOut)}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-[#111827] border border-slate-800">
          <p className="text-[11px] text-slate-400">Selisih Bersih</p>
          <p
            className={`text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5 ${
              totalIn - totalOut >= 0 ? "text-white" : "text-rose-400"
            }`}
          >
            {formatIDR(totalIn - totalOut, { showSign: true })}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari deskripsi / catatan..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
        >
          <option value="ALL">Semua Tipe Transaksi</option>
          <option value="INCOME">Pemasukan</option>
          <option value="EXPENSE">Pengeluaran</option>
          <option value="TRANSFER_OUT">Transfer Keluar</option>
          <option value="TRANSFER_IN">Transfer Masuk</option>
          <option value="CAPITAL_IN">Setoran Modal</option>
          <option value="OWNER_SALARY">Gaji Pemilik</option>
          <option value="OWNER_DRAW">Prive Pribadi</option>
        </select>
        <select
          value={walletFilter}
          onChange={(e) => setWalletFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
        >
          <option value="ALL">Semua Rekening / Dompet</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
        >
          <option value="ALL">Semua Platform / Channel</option>
          {channels.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Transaction List — Responsive Cards on HP, Table on Laptop */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
          Belum ada transaksi yang sesuai filter. Klik <strong>Catat Transaksi</strong> untuk memulai.
        </div>
      ) : (
        <div className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden">
          <div className="divide-y divide-slate-800/80">
            {transactions.map((t) => {
              const meta = TRANSACTION_TYPE_META[t.type] || TRANSACTION_TYPE_META.EXPENSE;
              const isPositive =
                t.type === "INCOME" || t.type === "CAPITAL_IN" || t.type === "TRANSFER_IN";
              return (
                <div
                  key={t.id}
                  className="p-4 hover:bg-slate-900/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateID(t.transactionDate)}
                      </span>
                      <span className="text-[11px] text-slate-500">•</span>
                      <span className="text-[11px] text-slate-300 font-medium">
                        {t.wallet.name}
                      </span>
                      {t.channel && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] text-sky-300">
                          {t.channel.name}
                        </span>
                      )}
                      {t.adPlatform && (
                        <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-[10px] text-rose-300 inline-flex items-center gap-1">
                          <Megaphone className="w-3 h-3" />
                          {t.adPlatform}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-semibold text-white">{t.description}</p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      {t.category && <span>Kategori: {t.category.name}</span>}
                      {t.sampleProduct && (
                        <span className="text-amber-300">
                          Sampel: {t.sampleProduct.name}
                        </span>
                      )}
                      {t.notes && <span className="text-slate-500">{t.notes}</span>}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        t.type.startsWith("TRANSFER")
                          ? "text-blue-400"
                          : isPositive
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {t.type.startsWith("TRANSFER")
                        ? formatIDR(t.baseAmountIdr)
                        : `${isPositive ? "+" : "-"}${formatIDR(t.baseAmountIdr)}`}
                    </p>

                    <div className="flex items-center gap-1">
                      {t.attachmentUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(t)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-medium inline-flex items-center gap-1.5 transition"
                          title="Lihat Preview Bukti Struk"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Bukti</span>
                          <Eye className="w-3.5 h-3.5 sm:hidden" />
                        </button>
                      )}
                      {!t.settlement && !t.transferPairId && (
                        <button
                          type="button"
                          onClick={() => setEditTarget(t)}
                          className="p-2 rounded-lg hover:bg-sky-500/15 text-slate-400 hover:text-sky-300 transition"
                          title="Edit Transaksi"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {!t.settlement && (
                        <button
                          type="button"
                          onClick={() => setVoidTarget(t)}
                          className="p-2 rounded-lg hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 transition"
                          title="Batalkan (Void) Transaksi"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Add Modal */}
      <QuickAddModal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        defaultTab={quickTab}
        onSuccess={loadData}
      />

      {/* Edit Transaction Modal */}
      <EditTransactionModal
        transaction={editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={loadData}
      />

      {/* Attachment Preview Lightbox */}
      <AttachmentPreviewModal
        open={Boolean(previewTarget?.attachmentUrl)}
        onClose={() => setPreviewTarget(null)}
        url={previewTarget?.attachmentUrl || null}
        title={previewTarget ? `Bukti: ${previewTarget.description}` : "Preview Bukti Transaksi"}
        fileName={
          previewTarget
            ? `${previewTarget.description} (${formatDateID(previewTarget.transactionDate)})`
            : undefined
        }
        kind={previewTarget?.attachmentType || undefined}
      />

      {/* Void Confirmation Modal */}
      <Modal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        title="Batalkan (Void) Transaksi"
        subtitle="Transaksi akan ditandai void dan saldo rekening otomatis dikembalikan"
      >
        <form onSubmit={confirmVoid} className="space-y-3.5">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
            <p className="text-white font-semibold">{voidTarget?.description}</p>
            <p className="text-slate-400">
              {voidTarget?.wallet.name} • {formatIDR(voidTarget?.baseAmountIdr || 0)}
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Alasan Pembatalan
            </label>
            <input
              type="text"
              required
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Contoh: Salah nominal / double input"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setVoidTarget(null)}
              className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-sm font-medium"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={voiding}
              className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
            >
              {voiding ? "Memproses..." : "Ya, Void Transaksi"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
