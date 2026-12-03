"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency, formatDateID, formatIDR } from "@/lib/money";
import {
  Repeat,
  Camera,
  Plus,
  CheckCircle2,
  Trash2,
  Loader2,
} from "lucide-react";

interface SubItem {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: string;
  nextBillingDate: string;
  wallet: { id: string; name: string } | null;
  category: { id: string; name: string } | null;
}

interface AssetItem {
  id: string;
  name: string;
  purchaseDate: string;
  purchaseCostIdr: number;
  salvageValueIdr: number;
  usefulLifeMonths: number;
  monthlyDepreciationIdr: number;
  monthsElapsed: number;
  accumulatedDepreciationIdr: number;
  currentBookValueIdr: number;
  notes: string | null;
}

export default function OperasionalPage() {
  const [subs, setSubs] = useState<SubItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [wallets, setWallets] = useState<{ id: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; type: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [subModal, setSubModal] = useState(false);
  const [assetModal, setAssetModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const [subForm, setSubForm] = useState({
    name: "",
    amount: "",
    currency: "IDR",
    billingCycle: "MONTHLY",
    nextBillingDate: today,
    walletId: "",
    categoryId: "",
  });

  const [assetForm, setAssetForm] = useState({
    name: "",
    purchaseDate: today,
    purchaseCostIdr: "",
    salvageValueIdr: "0",
    usefulLifeMonths: "24",
    recordExpense: false,
    walletId: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, aRes, wRes, cRes] = await Promise.all([
        fetch("/api/subscriptions").then((r) => r.json()),
        fetch("/api/assets").then((r) => r.json()),
        fetch("/api/wallets").then((r) => r.json()),
        fetch("/api/categories").then((r) => r.json()),
      ]);
      setSubs(sRes.subscriptions || []);
      setAssets(aRes.assets || []);
      const wList = wRes.wallets || [];
      setWallets(wList);
      setCategories((cRes.categories || []).filter((c: { type: string }) => c.type === "EXPENSE"));
      if (wList.length > 0 && !subForm.walletId) {
        setSubForm((f) => ({ ...f, walletId: wList[0].id }));
        setAssetForm((f) => ({ ...f, walletId: wList[0].id }));
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function createSub(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...subForm,
          amount: Number(subForm.amount),
          walletId: subForm.walletId || null,
          categoryId: subForm.categoryId || null,
        }),
      });
      if (res.ok) {
        setSubModal(false);
        setSubForm({ ...subForm, name: "", amount: "" });
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function paySubNow(id: string) {
    await fetch(`/api/subscriptions/${id}`, { method: "POST" });
    window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
    loadData();
  }

  async function deleteSub(id: string) {
    await fetch(`/api/subscriptions/${id}`, { method: "DELETE" });
    loadData();
  }

  async function createAsset(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...assetForm,
          purchaseCostIdr: Number(assetForm.purchaseCostIdr),
          salvageValueIdr: Number(assetForm.salvageValueIdr || 0),
          usefulLifeMonths: Number(assetForm.usefulLifeMonths || 24),
          walletId: assetForm.recordExpense ? assetForm.walletId || null : null,
        }),
      });
      if (res.ok) {
        setAssetModal(false);
        setAssetForm({ ...assetForm, name: "", purchaseCostIdr: "", notes: "" });
        window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
        loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteAsset(id: string) {
    await fetch(`/api/assets/${id}`, { method: "DELETE" });
    loadData();
  }

  const totalMonthlyDep = assets.reduce((s, a) => s + Number(a.monthlyDepreciationIdr), 0);
  const totalBookVal = assets.reduce((s, a) => s + Number(a.currentBookValueIdr), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Operasional, SaaS & Aset Gear</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Kelola tagihan rutin (CapCut, Canva, AI, Wi-Fi) agar tidak bocor halus serta depresiasi alat produksi
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubModal(true)}
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Langganan
          </button>
          <button
            type="button"
            onClick={() => setAssetModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Tambah Gear / Aset
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : (
        <>
          {/* Langganan Rutin */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Repeat className="w-4 h-4 text-purple-400" />
              Langganan Rutin Software, AI & Internet ({subs.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {subs.map((sub) => {
                const daysLeft = Math.ceil(
                  (new Date(sub.nextBillingDate).getTime() - Date.now()) / 86400000
                );
                const urgent = daysLeft <= 5;
                return (
                  <div
                    key={sub.id}
                    className={`p-4 rounded-2xl bg-[#111827] border flex flex-col justify-between gap-3 ${
                      urgent ? "border-amber-500/40" : "border-slate-800"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-500/15 text-purple-300">
                          {sub.billingCycle === "YEARLY" ? "Tahunan" : "Bulanan"}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            urgent ? "text-amber-300" : "text-slate-400"
                          }`}
                        >
                          {daysLeft <= 0 ? "Jatuh tempo!" : `${daysLeft} hari lagi`}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-2">{sub.name}</h3>
                      <p className="text-lg font-bold font-mono text-white mt-1">
                        {formatCurrency(sub.amount, sub.currency)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Jatuh tempo: {formatDateID(sub.nextBillingDate)}
                        {sub.wallet ? ` • ${sub.wallet.name}` : ""}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => paySubNow(sub.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        1-Klik Catat Bayar
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSub(sub.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Aset Tetap / Gear Produksi */}
          <section className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-400" />
                Aset Gear Produksi & Penyusutan Bulanan ({assets.length})
              </h2>
              <div className="flex gap-3 text-xs font-mono">
                <span className="text-slate-400">
                  Nilai Buku: <strong className="text-white">{formatIDR(totalBookVal)}</strong>
                </span>
                <span className="text-slate-400">
                  Depresiasi/bln:{" "}
                  <strong className="text-amber-300">{formatIDR(totalMonthlyDep)}</strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111827] border border-slate-800 divide-y divide-slate-800/80">
              {assets.map((a) => (
                <div
                  key={a.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">{a.name}</h3>
                    <p className="text-xs text-slate-400">
                      Beli: {formatDateID(a.purchaseDate)} • Harga {formatIDR(a.purchaseCostIdr)} •
                      Umur {a.usefulLifeMonths} bln (terpakai {a.monthsElapsed} bln)
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold font-mono text-sky-400">
                        Buku: {formatIDR(a.currentBookValueIdr)}
                      </p>
                      <p className="text-[11px] font-mono text-amber-300">
                        Susut {formatIDR(a.monthlyDepreciationIdr)}/bln
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAsset(a.id)}
                      className="p-2 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Modal Tambah Langganan */}
      <Modal
        open={subModal}
        onClose={() => setSubModal(false)}
        title="Tambah Langganan Rutin (SaaS / AI / Wi-Fi)"
      >
        <form onSubmit={createSub} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Layanan</label>
            <input
              type="text"
              required
              value={subForm.name}
              onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
              placeholder="Contoh: ChatGPT Plus / CapCut Pro / Kuota Konten"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nominal</label>
              <input
                type="number"
                required
                step="any"
                value={subForm.amount}
                onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Mata Uang</label>
              <select
                value={subForm.currency}
                onChange={(e) => setSubForm({ ...subForm, currency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
              >
                <option value="IDR">IDR (Rp)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Siklus</label>
              <select
                value={subForm.billingCycle}
                onChange={(e) => setSubForm({ ...subForm, billingCycle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="MONTHLY">Bulanan</option>
                <option value="YEARLY">Tahunan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Jatuh Tempo Berikutnya</label>
              <input
                type="date"
                required
                value={subForm.nextBillingDate}
                onChange={(e) => setSubForm({ ...subForm, nextBillingDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Dompet Pembayaran</label>
              <select
                value={subForm.walletId}
                onChange={(e) => setSubForm({ ...subForm, walletId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Kategori</label>
              <select
                value={subForm.categoryId}
                onChange={(e) => setSubForm({ ...subForm, categoryId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="">-- Pilih --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Langganan"}
          </button>
        </form>
      </Modal>

      {/* Modal Tambah Gear / Aset */}
      <Modal
        open={assetModal}
        onClose={() => setAssetModal(false)}
        title="Tambah Gear / Aset Produksi (CAPEX)"
        subtitle="Penyusutan bulanan otomatis dihitung di Laporan Laba Rugi Akrual"
      >
        <form onSubmit={createAsset} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Gear / Peralatan</label>
            <input
              type="text"
              required
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
              placeholder="Contoh: iPhone 15 Konten / DJI Mic / Ringlight"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Harga Beli (IDR)</label>
              <input
                type="number"
                required
                min={1}
                value={assetForm.purchaseCostIdr}
                onChange={(e) => setAssetForm({ ...assetForm, purchaseCostIdr: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tanggal Beli</label>
              <input
                type="date"
                required
                value={assetForm.purchaseDate}
                onChange={(e) => setAssetForm({ ...assetForm, purchaseDate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Umur Ekonomis (Bulan)</label>
              <input
                type="number"
                required
                min={1}
                value={assetForm.usefulLifeMonths}
                onChange={(e) => setAssetForm({ ...assetForm, usefulLifeMonths: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nilai Residu (IDR)</label>
              <input
                type="number"
                min={0}
                value={assetForm.salvageValueIdr}
                onChange={(e) => setAssetForm({ ...assetForm, salvageValueIdr: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={assetForm.recordExpense}
                onChange={(e) => setAssetForm({ ...assetForm, recordExpense: e.target.checked })}
                className="rounded bg-slate-800 border-slate-600 text-emerald-500"
              />
              Sekalian potong saldo dompet (untuk pembelian baru hari ini)
            </label>
            {assetForm.recordExpense && (
              <select
                value={assetForm.walletId}
                onChange={(e) => setAssetForm({ ...assetForm, walletId: e.target.value })}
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
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "Simpan Aset Produksi"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
