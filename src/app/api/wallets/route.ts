import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createWalletSchema = z.object({
  name: z.string().min(2, "Nama dompet minimal 2 karakter"),
  bankName: z.string().optional().nullable(),
  accountLast4: z.string().max(8).optional().nullable(),
  walletType: z.enum(["BANK_LOCAL", "EWALLET", "CASH", "CREDIT_CARD"]).default("BANK_LOCAL"),
  currency: z.enum(["IDR", "USD"]).default("IDR"),
  initialBalance: z.coerce.number().default(0),
  isLiability: z.boolean().default(false),
  isPrimaryPayout: z.boolean().default(false),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const wallets = await prisma.wallet.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    orderBy: [{ isPrimaryPayout: "desc" }, { createdAt: "asc" }],
  });

  return NextResponse.json(serializeDecimals({ wallets }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createWalletSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data dompet tidak valid");
  }

  const data = parsed.data;
  const wallet = await prisma.$transaction(async (tx) => {
    if (data.isPrimaryPayout) {
      await tx.wallet.updateMany({
        where: { workspaceId: session.workspace.id },
        data: { isPrimaryPayout: false },
      });
    }
    return tx.wallet.create({
      data: {
        workspaceId: session.workspace.id,
        name: data.name.trim(),
        bankName: data.bankName?.trim() || null,
        accountLast4: data.accountLast4?.trim() || null,
        walletType: data.walletType,
        currency: data.currency,
        initialBalance: data.initialBalance,
        currentBalance: data.initialBalance,
        isLiability: data.walletType === "CREDIT_CARD" ? true : data.isLiability,
        isPrimaryPayout: data.isPrimaryPayout,
      },
    });
  });

  return NextResponse.json(serializeDecimals({ wallet }), { status: 201 });
}
