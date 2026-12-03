"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp, Smartphone, Laptop, Landmark, ShieldCheck, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("owner@kreatorkas.id");
  const [password, setPassword] = useState("kreator123");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("Bisnis FB Pro & Affiliate");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, businessName, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Terjadi kesalahan");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090d16] flex flex-col lg:flex-row">
      {/* Left Hero — Desktop */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-emerald-950/70 via-[#0d1526] to-[#090d16] p-12 flex-col justify-between border-r border-slate-800/70">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <TrendingUp className="w-4 h-4" />
            Financial OS untuk Kreator & Affiliator Indonesia
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white leading-tight">
            Kreator<span className="text-emerald-400">Kas</span>
          </h1>
          <p className="mt-3 text-slate-300 text-base max-w-md leading-relaxed">
            Catat dan kendalikan keuangan bisnis <strong>FB Pro MK</strong>,{" "}
            <strong>Fanspage</strong>, <strong>Shopee Affiliate</strong>,{" "}
            <strong>TikTok Shop Affiliate</strong>, hingga ekspansi{" "}
            <strong>IG, TikTok & YouTube</strong> dalam satu dashboard akurat.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 max-w-md">
          <div className="flex items-start gap-3.5 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <Landmark className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-white">Pencairan Bank Lokal Presisi</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Lacak payout Meta USD → IDR (W-8BEN, wire fee, kurs & split FB Pro/Fanspage), PPh 21 Shopee, dan withdraw TikTok Affiliate.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex -space-x-1 text-sky-400 shrink-0 mt-0.5">
              <Laptop className="w-5 h-5" />
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Sinkron Laptop & HP (PWA)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Catat cepat & foto struk dari HP saat belanja sampel, analisis laba rugi & ekspor Excel lengkap dari Laptop.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-white">Pelacak ROI Produk Sampel & Dana Darurat</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Tahu persis produk sampel mana yang sudah BEP/profit, mana yang boncos, dan aman cadangkan dana darurat demonetisasi.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">KreatorKas MVP v1.0 • Multi-Platform Creator Accounting</p>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center mb-7">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 mb-3">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-white">
              Kreator<span className="text-emerald-400">Kas</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Keuangan Bisnis FB Pro MK, Fanspage & Affiliate
            </p>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-7 shadow-2xl">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`py-2 text-sm font-medium rounded-lg transition ${
                  mode === "login"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setEmail("");
                  setPassword("");
                  setError("");
                }}
                className={`py-2 text-sm font-medium rounded-lg transition ${
                  mode === "register"
                    ? "bg-emerald-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Buat Bisnis Baru
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nama Pemilik
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Nama Bisnis / Studio
                    </label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Contoh: Bisnis FB Pro & Affiliate"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === "login" ? "Masuk ke Dashboard" : "Buat Akun & Mulai dari Rp 0"}
              </button>
            </form>

            {mode === "login" && (
              <div className="mt-5 p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-400">
                <p className="font-medium text-slate-300 mb-1">Akun Demo Starter (Siap Coba):</p>
                <p className="font-mono text-emerald-400">owner@kreatorkas.id</p>
                <p className="font-mono text-slate-300">Password: kreator123</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Ingin mulai bersih dari Rp 0? Klik tab <strong>Buat Bisnis Baru</strong> di atas.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
