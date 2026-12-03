import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  businessName: z.string().min(2, "Nama bisnis minimal 2 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name: parsed.data.name.trim(),
          passwordHash: hashPassword(parsed.data.password),
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: parsed.data.businessName.trim(),
          ownerId: user.id,
          baseCurrency: "IDR",
          defaultUsdRate: 16000,
          taxScheme: "UMKM_05",
          customTaxRate: 0.5,
        },
      });

      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((c) => ({
          workspaceId: workspace.id,
          name: c.name,
          type: c.type,
          group: c.group,
          color: c.color,
          isSystem: true,
        })),
      });

      await tx.profitEnvelope.createMany({
        data: [
          { workspaceId: workspace.id, name: "Reinvestasi (Sampel & Ads)", code: "REINVEST", allocationPercent: 35, allocatedBalanceIdr: 0, color: "#3b82f6" },
          { workspaceId: workspace.id, name: "Gaji / Bagian Pemilik", code: "OWNER_PAY", allocationPercent: 30, allocatedBalanceIdr: 0, color: "#10b981" },
          { workspaceId: workspace.id, name: "Dana Darurat (Risiko Demonetisasi)", code: "EMERGENCY", allocationPercent: 25, allocatedBalanceIdr: 0, color: "#f59e0b" },
          { workspaceId: workspace.id, name: "Cadangan Pajak Tahunan", code: "TAX_RESERVE", allocationPercent: 10, allocatedBalanceIdr: 0, color: "#ef4444" },
        ],
      });

      // Default bank lokal + e-wallet + Meta Payout + FB Pro + Shopee & TikTok Affiliate starter
      const mainBank = await tx.wallet.create({
        data: {
          workspaceId: workspace.id,
          name: "Rekening Bank Lokal Utama",
          bankName: "Bank Lokal",
          walletType: "BANK_LOCAL",
          currency: "IDR",
          initialBalance: 0,
          currentBalance: 0,
          isPrimaryPayout: true,
        },
      });

      const shopeePay = await tx.wallet.create({
        data: {
          workspaceId: workspace.id,
          name: "ShopeePay",
          bankName: "ShopeePay",
          walletType: "EWALLET",
          currency: "IDR",
          initialBalance: 0,
          currentBalance: 0,
        },
      });

      const metaPayout = await tx.payoutAccount.create({
        data: {
          workspaceId: workspace.id,
          provider: "META",
          name: "Meta Payout Utama (Bank Lokal)",
          currency: "USD",
          minThreshold: 100,
          defaultTaxRate: 10,
          destinationWalletId: mainBank.id,
        },
      });

      await tx.channel.createMany({
        data: [
          {
            workspaceId: workspace.id,
            platformType: "FB_PRO",
            name: "FB Pro Utama",
            monetizationStatus: "MK_ACTIVE",
            payoutAccountId: metaPayout.id,
          },
          {
            workspaceId: workspace.id,
            platformType: "FB_FANSPAGE",
            name: "Fanspage Utama",
            monetizationStatus: "MK_ACTIVE",
            payoutAccountId: metaPayout.id,
          },
        ],
      });

      await tx.affiliateAccount.createMany({
        data: [
          {
            workspaceId: workspace.id,
            networkType: "SHOPEE",
            accountName: "Shopee Affiliate Utama",
            hasNpwp: true,
            defaultTaxRate: 2.5,
            primaryBankWalletId: mainBank.id,
            fallbackEwalletId: shopeePay.id,
          },
          {
            workspaceId: workspace.id,
            networkType: "TIKTOK_SHOP",
            accountName: "TikTok Shop Affiliate Utama",
            hasNpwp: true,
            defaultTaxRate: 0,
            primaryBankWalletId: mainBank.id,
          },
        ],
      });

      return user;
    });

    await createSession(created.id);
    return NextResponse.json(
      { user: { id: created.id, email: created.email, name: created.name } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Gagal membuat akun." }, { status: 500 });
  }
}
