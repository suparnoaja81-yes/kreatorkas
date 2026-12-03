import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const reconcileSchema = z.object({
  walletId: z.string().min(1),
  actualBalance: z.coerce.number(),
  reason: z.string().min(3, "Alasan penyesuaian wajib diisi"),
});

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = reconcileSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data rekonsiliasi tidak valid");
  }

  const wallet = await prisma.wallet.findFirst({
    where: { id: parsed.data.walletId, workspaceId: session.workspace.id, isActive: true },
  });
  if (!wallet) return jsonError("Dompet tidak ditemukan", 404);

  const current = toDecimal(wallet.currentBalance);
  const actual = toDecimal(parsed.data.actualBalance);
  const diff = actual.minus(current);

  if (diff.eq(0)) {
    return NextResponse.json({ message: "Saldo sudah cocok (selisih Rp 0)", diff: 0 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const absDiff = diff.abs().toNumber();
    const txType = diff.gt(0) ? "INCOME" : "EXPENSE";

    const transaction = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: wallet.id,
        type: txType,
        originalAmount: absDiff,
        originalCurrency: wallet.currency,
        exchangeRate: wallet.currency === "USD" ? Number(session.workspace.defaultUsdRate) : 1,
        baseAmountIdr:
          wallet.currency === "USD"
            ? diff.abs().mul(toDecimal(session.workspace.defaultUsdRate)).toNumber()
            : absDiff,
        transactionDate: new Date(),
        description: `Rekonsiliasi Saldo: ${wallet.name}`,
        notes: parsed.data.reason.trim(),
      },
    });

    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { currentBalance: actual.toNumber() },
    });

    return { transaction, wallet: updatedWallet, diff: diff.toNumber() };
  });

  return NextResponse.json(serializeDecimals(result));
}
