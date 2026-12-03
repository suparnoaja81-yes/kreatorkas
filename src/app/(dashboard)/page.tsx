"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatCurrency, formatDateID, formatIDR } from "@/lib/money";
import { PAYOUT_STATUS_META } from "@/lib/constants";
import {
  Wallet,
  Clock,
  TrendingUp,
  ShieldCheck,
  ArrowUpRight,
  CalendarClock,
  ShoppingBag,
  Megaphone,
  Loader2,
  Download,
} from "lucide-react";

interface DashboardData {
  workspace: { name: string; defaultUsdRate: number };
  summary: {
    totalCashIdr: number;
    totalLiabilityIdr: number;
    totalPendingIdr: number;
    totalReadyWithdrawIdr: number;
    totalOnHoldIdr: number;
    monthCashIncomeIdr: number;
    monthCashExpenseIdr: number;
    monthCashNetProfitIdr: number;
    monthAccrualIncomeIdr: number;
    monthAccrualExpenseIdr: number;
    monthAccrualNetProfitIdr: number;
    safeToSpendIdr: number;
    cashRunwayMonths: number;
    totalAdSpendIdr: number;
    merRatio: number | null;
  };
  wallets: { id: string; name: string; currentBalance: number; walletType: string }[];
  thresholdProgress: {
    id: string;
    name: string;
    currency: string;
    accumulated: number;
    minThreshold: number;
    percent: number;
    isReady: boolean;
    destinationWalletName: string;
    channelNames: string[];
  }[];
  payoutCalendar: {
    id: string;
    title: string;
    sourceType: string;
    status: string;
    grossAmount: number;
    currency: string;
    estimatedIdr: number;
    expectedPayoutDate: string;
    channelName: string;
  }[];
  cashFlowTrend: { month: string; income: number; expense: number; profit: number }[];
  channelStats: {
    id: string;
    name: string;
    platformLabel: string;
    color: string;
    revenueIdr: number;
    expenseIdr: number;
    netProfitIdr: number;
  }[];
  affiliateComparison: {
    shopee: { commissionIdr: number; pendingPayoutIdr: number };
    tiktokShop: { commissionIdr: number; withdrawableIdr: number };
  };
  sampleHighlights: {
    id: string;
    name: string;
    marketplace: string;
    acquisitionType: string;
    totalCostIdr: number;
    totalReturnIdr: number;
    netProfitIdr: number;
    roiPercent: number | null;
    bepStatus: string;
  }[];
  recentTransactions: {
    id: string;
    type: string;
    description: string;
    baseAmountIdr: number;
    transactionDate: string;
    wallet: { name: string };
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [basis, setBasis] = useState<"CASH" | "ACCRUAL">("CASH");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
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

  if (loading || !data) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
        <p className="text-xs">Memuat ringkasan keuangan bisnis...</p>
      </div>
    );
  }

  const s = data.summary;
  const activeIncome = basis === "CASH" ? s.monthCashIncomeIdr : s.monthAccrualIncomeIdr;
  const activeExpense = basis === "CASH" ? s.monthCashExpenseIdr : s.monthAccrualExpenseIdr;
  const activeProfit = basis === "CASH" ? s.monthCashNetProfitIdr : s.monthAccrualNetProfitIdr;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Dashboard Keuangan Bisnis</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {data.workspace.name} • Kurs Acuan USD: {formatIDR(data.workspace.defaultUsdRate)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setBasis("CASH")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                basis === "CASH" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Basis Kas
            </button>
            <button
              type="button"
              onClick={() => setBasis("ACCRUAL")}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                basis === "ACCRUAL"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Basis Akrual
            </button>
          </div>
          <a
            href="/api/export/excel"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Excel
          </a>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-950/50 to-[#111827] border border-emerald-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-300">Kas Riil (Bank & E-Wallet)</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-2">
            {formatIDR(s.totalCashIdr)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {data.wallets.length} dompet aktif •{" "}
            <Link href="/dompet" className="text-emerald-400 hover:underline">
              Kelola saldo →
            </Link>
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-amber-500/25">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-300">Piutang Payout Tertunda</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-2">
            {formatIDR(s.totalPendingIdr)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Siap cair/tarik: <span className="text-amber-300 font-mono">{formatIDR(s.totalReadyWithdrawIdr)}</span>
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              Laba Bersih Bulan Ini ({basis === "CASH" ? "Kas" : "Akrual"})
            </span>
            <TrendingUp className="w-4 h-4 text-sky-400" />
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              activeProfit >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatIDR(activeProfit, { showSign: true })}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Masuk {formatIDR(activeIncome, { compact: true })} • Keluar{" "}
            {formatIDR(activeExpense, { compact: true })}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Safe-to-Spend & Runway</span>
            <ShieldCheck className="w-4 h-4 text-purple-400" />
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-2 ${
              s.safeToSpendIdr >= 0 ? "text-white" : "text-amber-400"
            }`}
          >
            {formatIDR(s.safeToSpendIdr)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1.5">
            Ketahanan kas: <span className="text-purple-300 font-semibold">{s.cashRunwayMonths} bulan</span> operasional
          </p>
        </div>
      </div>

      {/* Meta Threshold & Shopee vs TikTok Affiliate Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Meta Threshold Progress */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Threshold Bank Lokal (Meta)</h2>
            <Link href="/payout" className="text-xs text-emerald-400 hover:underline flex items-center gap-0.5">
              Cairkan <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data.thresholdProgress.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada akun payout Meta/AdSense.</p>
          ) : (
            data.thresholdProgress.map((th) => (
              <div key={th.id} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white truncate pr-2">{th.name}</span>
                  <span
                    className={`font-mono font-bold ${
                      th.isReady ? "text-emerald-400" : "text-amber-300"
                    }`}
                  >
                    {th.percent}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      th.isReady ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                    style={{ width: `${th.percent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>{formatCurrency(th.accumulated, th.currency)}</span>
                  <span>Min {formatCurrency(th.minThreshold, th.currency)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Shopee Affiliate vs TikTok Shop Affiliate */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Shopee vs TikTok Affiliate</h2>
            <Link href="/affiliate" className="text-xs text-emerald-400 hover:underline flex items-center gap-0.5">
              Detail ROI <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-orange-950/25 border border-orange-500/25">
              <p className="text-[11px] font-semibold text-orange-300">Shopee Affiliate</p>
              <p className="text-base font-bold font-mono text-white mt-1">
                {formatIDR(data.affiliateComparison.shopee.commissionIdr)}
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Pending cair: {formatIDR(data.affiliateComparison.shopee.pendingPayoutIdr, { compact: true })}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-teal-950/25 border border-teal-500/25">
              <p className="text-[11px] font-semibold text-teal-300">TikTok Affiliate</p>
              <p className="text-base font-bold font-mono text-white mt-1">
                {formatIDR(data.affiliateComparison.tiktokShop.commissionIdr)}
              </p>
              <p className="text-[10px] text-teal-300 mt-1">
                Siap tarik: {formatIDR(data.affiliateComparison.tiktokShop.withdrawableIdr, { compact: true })}
              </p>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-rose-400" />
              Total Biaya Ads
            </span>
            <span className="font-mono font-semibold text-white">
              {formatIDR(s.totalAdSpendIdr)}
              {s.merRatio !== null && (
                <span className="text-emerald-400 ml-1.5">(MER {s.merRatio}x)</span>
              )}
            </span>
          </div>
        </div>

        {/* Payout Calendar 30 Hari */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-amber-400" />
              Kalender Payout Bank Lokal
            </h2>
          </div>
          {data.payoutCalendar.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada jadwal pencairan mendatang.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {data.payoutCalendar.map((item) => {
                const st = PAYOUT_STATUS_META[item.status] || PAYOUT_STATUS_META.ESTIMATED;
                return (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{item.title}</p>
                      <p className="text-[10px] text-slate-400">
                        {formatDateID(item.expectedPayoutDate)} • {st.label}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-bold text-amber-300">
                        {formatIDR(item.estimatedIdr, { compact: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Charts Row: 6-Month Trend + Profit per Platform/Channel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800">
          <h2 className="text-sm font-bold text-white mb-4">
            Tren Arus Kas 6 Bulan Terakhir (Masuk vs Keluar)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.cashFlowTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(v) => formatIDR(v, { compact: true }).replace("Rp ", "")}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => formatIDR(value)}
                />
                <Bar dataKey="income" name="Kas Masuk" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Kas Keluar" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Profit per Platform/Channel */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Profitabilitas per Channel</h2>
            <Link href="/platform" className="text-xs text-emerald-400 hover:underline">
              Atur
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.channelStats.map((ch) => (
              <div
                key={ch.id}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ch.color }}
                    />
                    <span className="font-semibold text-white truncate">{ch.name}</span>
                  </div>
                  <span
                    className={`font-mono font-bold shrink-0 ${
                      ch.netProfitIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {formatIDR(ch.netProfitIdr, { compact: true, showSign: true })}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>{ch.platformLabel}</span>
                  <span>
                    Omzet {formatIDR(ch.revenueIdr, { compact: true })} • Biaya{" "}
                    {formatIDR(ch.expenseIdr, { compact: true })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top ROI Sample Products + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              Performa ROI Produk Sampel
            </h2>
            <Link href="/affiliate" className="text-xs text-emerald-400 hover:underline">
              Semua Sampel →
            </Link>
          </div>
          {data.sampleHighlights.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada produk sampel tercatat.</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {data.sampleHighlights.map((sp) => (
                <div key={sp.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{sp.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {sp.marketplace === "TIKTOK_SHOP" ? "TikTok Shop" : "Shopee"} • Biaya{" "}
                      {formatIDR(sp.totalCostIdr, { compact: true })} → Komisi{" "}
                      {formatIDR(sp.totalReturnIdr, { compact: true })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono font-bold ${
                        sp.netProfitIdr >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {formatIDR(sp.netProfitIdr, { showSign: true })}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {sp.roiPercent === null ? "Free Sample" : `ROI ${sp.roiPercent}%`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Transaksi Terbaru</h2>
            <Link href="/transaksi" className="text-xs text-emerald-400 hover:underline">
              Lihat Buku Kas →
            </Link>
          </div>
          <div className="divide-y divide-slate-800/80">
            {data.recentTransactions.map((t) => {
              const isPos =
                t.type === "INCOME" || t.type === "CAPITAL_IN" || t.type === "TRANSFER_IN";
              return (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{t.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateID(t.transactionDate)} • {t.wallet.name}
                    </p>
                  </div>
                  <p
                    className={`font-mono font-bold shrink-0 ${
                      t.type.startsWith("TRANSFER")
                        ? "text-blue-400"
                        : isPos
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {t.type.startsWith("TRANSFER")
                      ? formatIDR(t.baseAmountIdr)
                      : `${isPos ? "+" : "-"}${formatIDR(t.baseAmountIdr)}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
