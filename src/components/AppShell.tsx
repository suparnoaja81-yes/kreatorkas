"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ReceiptText,
  Landmark,
  ShoppingBag,
  Tv,
  Wallet,
  Wrench,
  FileBarChart2,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
  TrendingUp,
} from "lucide-react";
import { QuickAddModal } from "@/components/QuickAddModal";

interface AppShellProps {
  userName: string;
  userEmail: string;
  workspaceName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ReceiptText },
  { href: "/payout", label: "Payout & Piutang", icon: Landmark },
  { href: "/affiliate", label: "Affiliate & Sampel", icon: ShoppingBag },
  { href: "/platform", label: "Platform & Akun", icon: Tv },
  { href: "/dompet", label: "Dompet & Alokasi", icon: Wallet },
  { href: "/operasional", label: "Operasional & Gear", icon: Wrench },
  { href: "/laporan", label: "Laporan & Pajak", icon: FileBarChart2 },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

export function AppShell({
  userName,
  workspaceName,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickOpen, setQuickOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex">
      {/* Desktop Sidebar (Laptop) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0d1322] border-r border-slate-800/80 z-30">
        <div className="p-5 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-white leading-none">
                Kreator<span className="text-emerald-400">Kas</span>
              </p>
              <p className="text-[11px] text-slate-400 truncate mt-1">{workspaceName}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="mt-4 w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition"
          >
            <Plus className="w-4 h-4" />
            Catat Cepat
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-emerald-600/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{userName}</p>
            <p className="text-[11px] text-emerald-400">Sinkron Laptop & HP</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar (HP) */}
        <header className="no-print lg:hidden sticky top-0 z-30 bg-[#0d1322]/95 backdrop-blur border-b border-slate-800/80 px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-none">
                Kreator<span className="text-emerald-400">Kas</span>
              </p>
              <p className="text-[10px] text-slate-400 truncate max-w-[170px] mt-0.5">
                {workspaceName}
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-slate-800/80 text-slate-200 hover:bg-slate-700"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (HP 1-tangan) */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0d1322]/95 backdrop-blur border-t border-slate-800 px-2 py-1.5 flex items-center justify-around">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium ${
            isActive("/") ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          Home
        </Link>

        <Link
          href="/transaksi"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium ${
            isActive("/transaksi") ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <ReceiptText className="w-5 h-5" />
          Kas
        </Link>

        <button
          type="button"
          onClick={() => setQuickOpen(true)}
          className="-mt-6 w-14 h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-950 flex items-center justify-center border-4 border-[#090d16] active:scale-95 transition"
          aria-label="Catat Cepat"
        >
          <Plus className="w-7 h-7" />
        </button>

        <Link
          href="/payout"
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium ${
            isActive("/payout") ? "text-emerald-400" : "text-slate-400"
          }`}
        >
          <Landmark className="w-5 h-5" />
          Payout
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-medium text-slate-400"
        >
          <Menu className="w-5 h-5" />
          Lainnya
        </button>
      </nav>

      {/* Mobile Full Menu Sheet */}
      {mobileMenuOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full bg-[#111827] border-t border-slate-800 rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">Semua Menu KreatorKas</h3>
                <p className="text-xs text-slate-400">{userName} • {workspaceName}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border text-center transition ${
                      active
                        ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-900/80 border-slate-800 text-slate-300"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Keluar Akun
            </button>
          </div>
        </div>
      )}

      {/* Global Quick Add Modal */}
      <QuickAddModal open={quickOpen} onClose={() => setQuickOpen(false)} />
    </div>
  );
}
