"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { QuickAddModal } from "@/components/QuickAddModal";
import { WALLET_TYPE_LABELS } from "@/lib/constants";
import { formatIDR } from "@/lib/money";
import {
  Wallet,
  Plus,
  ArrowRightLeft,
  Scale,
  PiggyBank,
  Loader2,
  ShieldAlert,
} from "lucide-react";

interface WalletItem {
  id: string;
  name: string;
  bankName: string | null;
  accountLast4: string | null;
  walletType: string;
  currency: string;
  currentBalance: number;
  isLiability: boolean;
  isPrimaryPayout: boolean;
}

interface EnvelopeItem {
  id: string;
  name: string;
  code: string;
  allocationPercent: number;
  allocatedBalanceIdr: number;
  color: string;
}

export default function DompetPage() {
  const [wallets, setWallets] = useState<WalletItem[]>([]);
  const [envelopes, setEnvelopes] = useState<EnvelopeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [addModal, setAddModal] = useState(false);
  const [transferModal, setTransferModal] = useState(false);
  const [reconcileWallet, setReconcileWallet] = useState<WalletItem | null>(null);
  const [allocateModal, setAllocateModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [walletForm, setWalletForm] = useState({
    name: "",
    bankName: "",
    accountLast4: "",
    walletType: "BANK_LOCAL",
    initialBalance: "0",
    isPrimaryPayout: false,
  });

  const [reconcileForm, setReconcileForm] = useState({
    actualBalance: "",
    reason: "",
  });

  const [allocateAmount, setAllocateAmount] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, eRes] = await Promise.all([
        fetch("/api/wallets").then((r) => r.json()),
        fetch("/api/envelopes").then((r) => r.json()),
      ]);
      setWallets(wRes.wallets || []);
      setEnvelopes(eRes.envelopes || []);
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

  async function createWallet(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...walletForm,
          initialBalance: Number(walletForm.initialBalance || 0),
          isLiability: walletForm.walletType === "CREDIT_CARD",
        }),
      });
      if (res.ok) {
        setAddModal(false);
        setWalletForm({
          name: "",
          bankName: "",
          accountLast4: "",
          walletType: "BANK_LOCAL",
          initialBalance: "0",
          isPrimaryPayout: false,
        });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitReconcile(e: React.FormEvent) {
    e.preventDefault();
    if (!reconcileWallet) return;
    setSaving(true);
    try {
      const res = await fetch("/api/wallets/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletId: reconcileWallet.id,
          actualBalance: Number(reconcileForm.actualBalance),
          reason: reconcileForm.reason,
        }),
      });
      if (res.ok) {
        setReconcileWallet(null);
        setReconcileForm({ actualBalance: "", reason: "" });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitAllocate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/envelopes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountIdr: Number(allocateAmount) }),
      });
      if (res.ok) {
        setAllocateModal(false);
        setAllocateAmount("");
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  const totalCash = wallets
    .filter((w) => !w.isLiability)
    .reduce((sum, w) => sum + Number(w.currentBalance), 0);
  const totalEnvelopes = envelopes.reduce(
    (sum, e) => sum + Number(e.allocatedBalanceIdr),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Dompet Bank Lokal & Alokasi Profit</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Pantau saldo rekening bank lokal, ShopeePay, transfer internal, rekonsiliasi m-Banking & dana darurat bisnis
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTransferModal(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Transfer Dompet
          </button>
          <button
            type="button"
            onClick={() => setAddModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Dompet
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : (
        <>
          {/* Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-[#111827] border border-emerald-500/30">
              <p className="text-xs text-emerald-300 font-medium">Total Kas Riil (Bank Lokal + E-Wallet)</p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1">
                {formatIDR(totalCash)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Siap direkonsiliasi langsung dengan mutasi m-Banking & ShopeePay Anda
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Total Teralokasi di Kantong Profit
                </p>
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white mt-1">
                  {formatIDR(totalEnvelopes)}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Sisa kas belum dialokasi: {formatIDR(totalCash - totalEnvelopes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAllocateModal(true)}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold"
              >
                Alokasikan Profit
              </button>
            </div>
          </div>

          {/* Wallets Grid */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              Daftar Rekening & Dompet ({wallets.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {wallets.map((w) => (
                <div
                  key={w.id}
                  className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {WALLET_TYPE_LABELS[w.walletType] || w.walletType}
                      </span>
                      {w.isPrimaryPayout && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Bank Payout Utama
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white mt-2.5">{w.name}</h3>
                    <p className="text-xs text-slate-400">
                      {w.bankName || "-"}
                      {w.accountLast4 ? ` • •••• ${w.accountLast4}` : ""}
                    </p>
                    <p
                      className={`text-xl font-bold font-mono tabular-nums mt-3 ${
                        w.isLiability ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      {formatIDR(w.currentBalance)}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setReconcileWallet(w);
                        setReconcileForm({
                          actualBalance: String(Math.round(w.currentBalance)),
                          reason: "",
                        });
                      }}
                      className="text-xs text-sky-400 hover:text-sky-300 font-medium flex items-center gap-1.5"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      Cocokkan Saldo m-Banking
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Profit Envelopes */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <PiggyBank className="w-4 h-4 text-amber-400" />
              Kantong Alokasi Profit (Profit First & Dana Darurat Demonetisasi)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {envelopes.map((env) => (
                <div
                  key={env.id}
                  className="p-4 rounded-2xl bg-[#111827] border border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: env.color }}
                    />
                    <span className="text-xs font-mono font-bold text-slate-300 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                      {env.allocationPercent}%
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white mt-3">{env.name}</h3>
                  <p className="text-lg font-bold font-mono tabular-nums text-emerald-400 mt-1.5">
                    {formatIDR(env.allocatedBalanceIdr)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Modal Tambah Dompet */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        title="Tambah Rekening Bank Lokal / Dompet"
        subtitle="Pisahkan rekening payout bisnis, operasional ads, dan e-wallet"
      >
        <form onSubmit={createWallet} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Tipe Dompet</label>
            <select
              value={walletForm.walletType}
              onChange={(e) => setWalletForm({ ...walletForm, walletType: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              {Object.entries(WALLET_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Dompet / Rekening</label>
            <input
              type="text"
              required
              value={walletForm.name}
              onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })}
              placeholder="Contoh: Bank Mandiri (Tabungan Pajak & Darurat)"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nama Bank / Penyedia</label>
              <input
                type="text"
                value={walletForm.bankName}
                onChange={(e) => setWalletForm({ ...walletForm, bankName: e.target.value })}
                placeholder="BCA / Mandiri / SeaBank / BRI"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">4 Digit Akhir Rekening</label>
              <input
                type="text"
                maxLength={4}
                value={walletForm.accountLast4}
                onChange={(e) => setWalletForm({ ...walletForm, accountLast4: e.target.value })}
                placeholder="1234"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Saldo Awal (IDR)</label>
            <input
              type="number"
              inputMode="numeric"
              value={walletForm.initialBalance}
              onChange={(e) => setWalletForm({ ...walletForm, initialBalance: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={walletForm.isPrimaryPayout}
              onChange={(e) =>
                setWalletForm({ ...walletForm, isPrimaryPayout: e.target.checked })
              }
              className="rounded border-slate-600 bg-slate-900 text-emerald-500"
            />
            Jadikan Rekening Bank Lokal Utama penerima Payout
          </label>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Dompet"}
          </button>
        </form>
      </Modal>

      {/* Modal Rekonsiliasi Saldo */}
      <Modal
        open={Boolean(reconcileWallet)}
        onClose={() => setReconcileWallet(null)}
        title={`Rekonsiliasi Saldo: ${reconcileWallet?.name || ""}`}
        subtitle="Cocokkan saldo aplikasi dengan saldo aktual di m-Banking / E-Wallet"
      >
        <form onSubmit={submitReconcile} className="space-y-3.5">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs flex justify-between">
            <span className="text-slate-400">Saldo di Aplikasi Saat Ini:</span>
            <span className="font-mono font-bold text-white">
              {formatIDR(reconcileWallet?.currentBalance || 0)}
            </span>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Saldo Riil di m-Banking / Dompet (IDR)
            </label>
            <input
              type="number"
              required
              value={reconcileForm.actualBalance}
              onChange={(e) =>
                setReconcileForm({ ...reconcileForm, actualBalance: e.target.value })
              }
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-base font-mono font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Alasan Selisih (Wajib untuk Audit)
            </label>
            <input
              type="text"
              required
              value={reconcileForm.reason}
              onChange={(e) => setReconcileForm({ ...reconcileForm, reason: e.target.value })}
              placeholder="Contoh: Biaya admin bulanan bank Rp 15.000 / bunga bank"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyesuaikan..." : "Simpan Rekonsiliasi"}
          </button>
        </form>
      </Modal>

      {/* Modal Alokasikan Profit */}
      <Modal
        open={allocateModal}
        onClose={() => setAllocateModal(false)}
        title="Alokasikan Laba Bersih ke Kantong Profit"
        subtitle="Membagi nominal laba secara otomatis sesuai persentase tiap kantong"
      >
        <form onSubmit={submitAllocate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Nominal Laba Bersih yang Ingin Dibagi (IDR)
            </label>
            <input
              type="number"
              required
              min={1}
              value={allocateAmount}
              onChange={(e) => setAllocateAmount(e.target.value)}
              placeholder="Contoh: 2000000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-base font-mono font-bold text-white"
            />
          </div>
          {Number(allocateAmount) > 0 && (
            <div className="space-y-1.5 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <p className="font-semibold text-slate-300 mb-1.5">Simulasi Pembagian:</p>
              {envelopes.map((env) => (
                <div key={env.id} className="flex justify-between">
                  <span className="text-slate-400">
                    {env.name} ({env.allocationPercent}%)
                  </span>
                  <span className="font-mono font-semibold text-emerald-400">
                    +{formatIDR((Number(allocateAmount) * env.allocationPercent) / 100)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold"
          >
            {saving ? "Mengalokasikan..." : "Jalankan Alokasi Profit"}
          </button>
        </form>
      </Modal>

      {/* Transfer Modal via QuickAddModal */}
      <QuickAddModal
        open={transferModal}
        onClose={() => setTransferModal(false)}
        defaultTab="TRANSFER"
        onSuccess={loadData}
      />
    </div>
  );
}
