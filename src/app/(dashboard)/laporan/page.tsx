"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDateID, formatIDR } from "@/lib/money";
import { Download, Printer, Loader2, ShieldAlert } from "lucide-react";

interface ReportsResponse {
  period: { startDate: string; endDate: string };
  pnl: {
    cashBasis: {
      totalIncomeIdr: number;
      cogsIdr: number;
      opexIdr: number;
      capexIdr: number;
      grossProfitIdr: number;
      netProfitIdr: number;
      incomeBreakdown: { name: string; group: string; amount: number }[];
      expenseBreakdown: { name: string; group: string; amount: number }[];
    };
    accrualBasis: {
      totalRevenueIdr: number;
      cogsIdr: number;
      opexIdr: number;
      depreciationIdr: number;
      netProfitIdr: number;
    };
  };
  cashFlow: {
    operatingIdr: number;
    investingIdr: number;
    financingIdr: number;
    capitalInIdr: number;
    ownerSalaryIdr: number;
    ownerDrawIdr: number;
    netCashFlowIdr: number;
  };
  balanceSheet: {
    cashAssetsIdr: number;
    pendingReceivablesIdr: number;
    gearBookValueIdr: number;
    totalAssetsIdr: number;
    creditCardLiabilitiesIdr: number;
    taxReserveLiabilityIdr: number;
    totalLiabilitiesIdr: number;
    netEquityIdr: number;
  };
  tax: {
    scheme: string;
    effectiveRatePercent: number;
    estimatedTaxReserveIdr: number;
    totalTaxWithheldIdr: number;
    withholdings: {
      id: string;
      taxType: string;
      issuerName: string;
      taxYear: number;
      grossAmountIdr: number;
      taxAmountIdr: number;
      notes: string | null;
      createdAt: string;
    }[];
  };
}

export default function LaporanPage() {
  const now = new Date();
  const [startDate, setStartDate] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(now.toISOString().slice(0, 10));
  const [channelId, setChannelId] = useState("ALL");
  const [channels, setChannels] = useState<{ id: string; name: string }[]>([]);
  const [tab, setTab] = useState<"PNL" | "CASHFLOW" | "BALANCE" | "TAX">("PNL");
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ startDate, endDate });
      if (channelId !== "ALL") params.set("channelId", channelId);
      const [repRes, chRes] = await Promise.all([
        fetch(`/api/reports?${params.toString()}`).then((r) => r.json()),
        fetch("/api/channels").then((r) => r.json()),
      ]);
      setData(repRes);
      setChannels(chRes.channels || []);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, channelId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Laporan Keuangan & Pajak</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Laba Rugi (Kas & Akrual), Arus Kas, Neraca Sederhana, serta Arsip Bukti Potong W-8BEN & PPh 21
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export/excel"
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Ekspor Excel (.xlsx)
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print p-3.5 rounded-2xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Dari Tanggal</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Sampai Tanggal</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Filter Channel / Platform</label>
          <select
            value={channelId}
            onChange={(e) => setChannelId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="ALL">Semua Channel (Konsolidasi Bisnis)</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="no-print flex flex-wrap gap-1.5">
        {[
          { key: "PNL", label: "Laba Rugi (P&L)" },
          { key: "CASHFLOW", label: "Arus Kas (Cash Flow)" },
          { key: "BALANCE", label: "Neraca (Balance Sheet)" },
          { key: "TAX", label: "Pajak & Bukti Potong" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
              tab === t.key
                ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="py-14 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        </div>
      ) : tab === "PNL" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Laba Rugi Basis Kas */}
          <div className="print-card p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Laporan Laba Rugi — Basis Kas</h2>
              <p className="text-xs text-slate-400">
                Uang yang benar-benar masuk & keluar dari rekening pada periode {formatDateID(startDate)} –{" "}
                {formatDateID(endDate)}
              </p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300 font-medium">Total Pendapatan Cair</span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatIDR(data.pnl.cashBasis.totalIncomeIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Biaya Langsung Konten (COGS: Sampel, Ads, Talent)</span>
                <span className="font-mono text-rose-300">
                  -{formatIDR(data.pnl.cashBasis.cogsIdr)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-y border-slate-800 font-semibold">
                <span className="text-white">Laba Kotor (Gross Profit)</span>
                <span className="font-mono text-white">
                  {formatIDR(data.pnl.cashBasis.grossProfitIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Biaya Operasional (OPEX: SaaS, AI, Internet, Admin)</span>
                <span className="font-mono text-rose-300">
                  -{formatIDR(data.pnl.cashBasis.opexIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Belanja Gear / Aset (CAPEX Kas Keluar)</span>
                <span className="font-mono text-rose-300">
                  -{formatIDR(data.pnl.cashBasis.capexIdr)}
                </span>
              </div>
              <div className="flex justify-between py-3 border-t-2 border-emerald-500/40 text-base font-bold">
                <span className="text-white">Laba Bersih (Basis Kas)</span>
                <span
                  className={`font-mono ${
                    data.pnl.cashBasis.netProfitIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatIDR(data.pnl.cashBasis.netProfitIdr, { showSign: true })}
                </span>
              </div>
            </div>
          </div>

          {/* Laba Rugi Basis Akrual */}
          <div className="print-card p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Laporan Laba Rugi — Basis Akrual</h2>
              <p className="text-xs text-slate-400">
                Termasuk pendapatan estimasi MK/Affiliate periode ini & beban penyusutan gear
              </p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300 font-medium">Pendapatan Diakui (Earned)</span>
                <span className="font-mono font-bold text-sky-400">
                  {formatIDR(data.pnl.accrualBasis.totalRevenueIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Biaya Langsung Konten (COGS)</span>
                <span className="font-mono text-rose-300">
                  -{formatIDR(data.pnl.accrualBasis.cogsIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Biaya Operasional (OPEX)</span>
                <span className="font-mono text-rose-300">
                  -{formatIDR(data.pnl.accrualBasis.opexIdr)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-xs text-slate-400">
                <span>Beban Penyusutan Gear (Depresiasi)</span>
                <span className="font-mono text-amber-300">
                  -{formatIDR(data.pnl.accrualBasis.depreciationIdr)}
                </span>
              </div>
              <div className="flex justify-between py-3 border-t-2 border-sky-500/40 text-base font-bold">
                <span className="text-white">Laba Bersih (Basis Akrual)</span>
                <span
                  className={`font-mono ${
                    data.pnl.accrualBasis.netProfitIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {formatIDR(data.pnl.accrualBasis.netProfitIdr, { showSign: true })}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : tab === "CASHFLOW" ? (
        <div className="print-card p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4 max-w-2xl">
          <h2 className="text-base font-bold text-white">Laporan Arus Kas (Cash Flow Statement)</h2>
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between">
              <div>
                <p className="font-semibold text-white">Arus Kas Aktivitas Operasional</p>
                <p className="text-xs text-slate-400">Payout cair dikurangi biaya sampel, ads & OPEX</p>
              </div>
              <span className="font-mono font-bold text-emerald-400">
                {formatIDR(data.cashFlow.operatingIdr, { showSign: true })}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex justify-between">
              <div>
                <p className="font-semibold text-white">Arus Kas Aktivitas Investasi (Gear / CAPEX)</p>
                <p className="text-xs text-slate-400">Pembelian HP, mic, lighting & peralatan studio</p>
              </div>
              <span className="font-mono font-bold text-amber-300">
                {formatIDR(data.cashFlow.investingIdr, { showSign: true })}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <div className="flex justify-between">
                <p className="font-semibold text-white">Arus Kas Pendanaan (Modal, Gaji Owner & Prive)</p>
                <span className="font-mono font-bold text-sky-400">
                  {formatIDR(data.cashFlow.financingIdr, { showSign: true })}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Setoran Modal: {formatIDR(data.cashFlow.capitalInIdr)} • Gaji Owner:{" "}
                {formatIDR(data.cashFlow.ownerSalaryIdr)} • Prive: {formatIDR(data.cashFlow.ownerDrawIdr)}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-700 flex justify-between text-base font-bold">
              <span className="text-white">Perubahan Kas Bersih (Net Cash Flow)</span>
              <span
                className={`font-mono ${
                  data.cashFlow.netCashFlowIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {formatIDR(data.cashFlow.netCashFlowIdr, { showSign: true })}
              </span>
            </div>
          </div>
        </div>
      ) : tab === "BALANCE" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="print-card p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-emerald-400">ASET BISNIS (Per Hari Ini)</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Kas & Bank Lokal + E-Wallet</span>
                <span className="font-mono text-white">{formatIDR(data.balanceSheet.cashAssetsIdr)}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Piutang Payout Tertunda (Meta/Shopee/TikTok)</span>
                <span className="font-mono text-amber-300">
                  {formatIDR(data.balanceSheet.pendingReceivablesIdr)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Nilai Buku Aset Gear Produksi</span>
                <span className="font-mono text-sky-300">
                  {formatIDR(data.balanceSheet.gearBookValueIdr)}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <span className="text-white">Total Aset</span>
                <span className="font-mono text-emerald-400">
                  {formatIDR(data.balanceSheet.totalAssetsIdr)}
                </span>
              </div>
            </div>
          </div>

          <div className="print-card p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
            <h2 className="text-base font-bold text-rose-400">LIABILITAS & EKUITAS BERSIH</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Utang Kartu Kredit / PayLater Ads</span>
                <span className="font-mono text-rose-300">
                  {formatIDR(data.balanceSheet.creditCardLiabilitiesIdr)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800">
                <span className="text-slate-300">Cadangan Pajak Teralokasi</span>
                <span className="font-mono text-amber-300">
                  {formatIDR(data.balanceSheet.taxReserveLiabilityIdr)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-800 font-semibold">
                <span className="text-slate-200">Total Liabilitas</span>
                <span className="font-mono text-rose-400">
                  {formatIDR(data.balanceSheet.totalLiabilitiesIdr)}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <span className="text-white">Ekuitas / Kekayaan Bersih Bisnis</span>
                <span className="font-mono text-emerald-400">
                  {formatIDR(data.balanceSheet.netEquityIdr)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">
                Estimasi Cadangan Pajak Periode ({data.tax.scheme === "UMKM_05" ? "PPh Final UMKM 0,5%" : `Custom ${data.tax.effectiveRatePercent}%`})
              </p>
              <p className="text-2xl font-bold font-mono text-amber-400 mt-1">
                {formatIDR(data.tax.estimatedTaxReserveIdr)}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-[#111827] border border-slate-800">
              <p className="text-xs text-slate-400">
                Total Pajak Sudah Dipotong Platform (W-8BEN / PPh 21)
              </p>
              <p className="text-2xl font-bold font-mono text-sky-400 mt-1">
                {formatIDR(data.tax.totalTaxWithheldIdr)}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              <strong>Catatan Kepatuhan:</strong> Angka cadangan pajak adalah alat bantu pencadangan kas (*tax reserve*). Konsultasikan pelaporan SPT Tahunan dan pemanfaatan kredit pajak luar negeri (Form 1042-S) / PPh 21 Shopee dengan konsultan pajak atau KPP terdaftar.
            </span>
          </div>

          <div className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">
                Arsip Bukti Potong Pajak ({data.tax.withholdings.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-800/80">
              {data.tax.withholdings.length === 0 ? (
                <p className="p-5 text-xs text-slate-400">
                  Belum ada catatan bukti potong pajak. Otomatis terisi saat Anda mencairkan payout Meta (W-8BEN) atau Shopee (PPh 21).
                </p>
              ) : (
                data.tax.withholdings.map((tw) => (
                  <div
                    key={tw.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[10px] text-amber-300">
                        {tw.taxType} • {tw.taxYear}
                      </span>
                      <p className="font-semibold text-white mt-1">{tw.issuerName}</p>
                      {tw.notes && <p className="text-slate-400 mt-0.5">{tw.notes}</p>}
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold font-mono text-amber-400">
                        {formatIDR(tw.taxAmountIdr)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Bruto: {formatIDR(tw.grossAmountIdr)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
