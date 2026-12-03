import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createAffiliateSchema = z.object({
  networkType: z.enum(["SHOPEE", "TIKTOK_SHOP", "OTHER"]),
  accountName: z.string().min(2, "Nama akun affiliate minimal 2 karakter"),
  hasNpwp: z.boolean().default(true),
  defaultTaxRate: z.coerce.number().min(0).max(30).default(2.5),
  primaryBankWalletId: z.string().optional().nullable(),
  fallbackEwalletId: z.string().optional().nullable(),
  withdrawableBalanceIdr: z.coerce.number().min(0).default(0),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const affiliates = await prisma.affiliateAccount.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    include: {
      primaryBankWallet: true,
      fallbackEwallet: true,
      subIdMappings: {
        include: { channel: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(serializeDecimals({ affiliates }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createAffiliateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data akun affiliate tidak valid");
  }

  const affiliate = await prisma.affiliateAccount.create({
    data: {
      workspaceId: session.workspace.id,
      networkType: parsed.data.networkType,
      accountName: parsed.data.accountName.trim(),
      hasNpwp: parsed.data.hasNpwp,
      defaultTaxRate: parsed.data.defaultTaxRate,
      primaryBankWalletId: parsed.data.primaryBankWalletId || null,
      fallbackEwalletId: parsed.data.fallbackEwalletId || null,
      withdrawableBalanceIdr: parsed.data.withdrawableBalanceIdr,
    },
    include: { primaryBankWallet: true, fallbackEwallet: true, subIdMappings: true },
  });

  return NextResponse.json(serializeDecimals({ affiliate }), { status: 201 });
}
