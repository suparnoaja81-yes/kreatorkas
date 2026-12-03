import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "KreatorKas — Keuangan Bisnis Kreator & Affiliate",
  description:
    "Aplikasi pencatatan keuangan bisnis kreator FB Pro MK, Fanspage, Shopee & TikTok Affiliate, Instagram, dan YouTube dengan pencairan Bank Lokal.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "KreatorKas",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="font-sans antialiased bg-[#090d16] text-slate-100">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
