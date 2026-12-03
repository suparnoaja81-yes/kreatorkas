"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Save, Smartphone, CheckCircle2, Plus, Loader2 } from "lucide-react";

export default function PengaturanPage() {
  const [name, setName] = useState("");
  const [defaultUsdRate, setDefaultUsdRate] = useState("16000");
  const [taxScheme, setTaxScheme] = useState("UMKM_05");
  const [customTaxRate, setCustomTaxRate] = useState("0.5");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [catGroup, setCatGroup] = useState("OPEX");
  const [addingCat, setAddingCat] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/workspace").then((r) => r.json());
      if (res.workspace) {
        setName(res.workspace.name);
        setDefaultUsdRate(String(res.workspace.defaultUsdRate));
        setTaxScheme(res.workspace.taxScheme);
        setCustomTaxRate(String(res.workspace.customTaxRate));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          defaultUsdRate: Number(defaultUsdRate),
          taxScheme,
          customTaxRate: Number(customTaxRate),
        }),
      });
      if (res.ok) {
        setSavedMsg("Pengaturan bisnis berhasil disimpan!");
        window.dispatchEvent(new CustomEvent("kreatorkas:refresh"));
      }
    } finally {
      setSaving(false);
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName.trim(),
          type: catType,
          group: catGroup,
        }),
      });
      if (res.ok) {
        setCatName("");
        setSavedMsg("Kategori baru berhasil ditambahkan!");
      }
    } finally {
      setAddingCat(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Pengaturan Bisnis & Backup</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
          Atur profil bisnis, kurs acuan USD→IDR, skema estimasi pajak, kategori kustom & ekspor backup data
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      {/* Profil & Pajak */}
      <form
        onSubmit={saveWorkspace}
        className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4"
      >
        <h2 className="text-sm font-bold text-white">Profil Bisnis & Perpajakan</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama Bisnis / Studio</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Kurs Acuan Default (IDR per $1 USD)
            </label>
            <input
              type="number"
              required
              value={defaultUsdRate}
              onChange={(e) => setDefaultUsdRate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Skema Estimator Cadangan Pajak
            </label>
            <select
              value={taxScheme}
              onChange={(e) => setTaxScheme(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
            >
              <option value="UMKM_05">PPh Final UMKM 0,5% dari Omzet</option>
              <option value="CUSTOM">Persentase Custom / Estimasi NPPN</option>
            </select>
          </div>
          {taxScheme === "CUSTOM" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Persentase Cadangan Pajak (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={customTaxRate}
                onChange={(e) => setCustomTaxRate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? "Menyimpan..." : "Simpan Pengaturan"}
        </button>
      </form>

      {/* Tambah Kategori Kustom */}
      <form
        onSubmit={addCategory}
        className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4"
      >
        <h2 className="text-sm font-bold text-white">Tambah Kategori Transaksi Kustom</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Nama kategori baru..."
            className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
          />
          <select
            value={catType}
            onChange={(e) => {
              const t = e.target.value as "EXPENSE" | "INCOME";
              setCatType(t);
              setCatGroup(t === "INCOME" ? "MONETIZATION" : "OPEX");
            }}
            className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
          >
            <option value="EXPENSE">Pengeluaran</option>
            <option value="INCOME">Pemasukan</option>
          </select>
          <select
            value={catGroup}
            onChange={(e) => setCatGroup(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
          >
            {catType === "EXPENSE" ? (
              <>
                <option value="COGS">Biaya Langsung (COGS)</option>
                <option value="OPEX">Biaya Operasional (OPEX)</option>
                <option value="CAPEX">Aset / Gear (CAPEX)</option>
              </>
            ) : (
              <>
                <option value="MONETIZATION">Monetisasi Platform</option>
                <option value="AFFILIATE">Komisi Affiliate</option>
                <option value="ENDORSEMENT">Endorsement / Brand</option>
                <option value="RECOVERY">Pemulihan Biaya</option>
              </>
            )}
          </select>
        </div>
        <button
          type="submit"
          disabled={addingCat}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Tambah Kategori
        </button>
      </form>

      {/* Backup & PWA Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-white">Backup & Portabilitas Data</h2>
          <p className="text-xs text-slate-400">
            Seluruh data keuangan milik Anda 100%. Unduh laporan Excel atau arsip JSON penuh kapan saja.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="/api/export/excel"
              className="px-4 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Unduh Laporan Excel (.xlsx)
            </a>
            <a
              href="/api/export/backup"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Unduh Backup Penuh (JSON)
            </a>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2.5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            Pasang di HP (PWA)
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Saat aplikasi sudah di-deploy ke Vercel + Supabase:
          </p>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            <li>
              <strong>Android (Chrome):</strong> Buka URL aplikasi → ketuk menu titik tiga →{" "}
              <em>Tambahkan ke layar utama / Install App</em>.
            </li>
            <li>
              <strong>iPhone (Safari):</strong> Buka URL → ketuk ikon <em>Share</em> →{" "}
              <em>Add to Home Screen</em>.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
