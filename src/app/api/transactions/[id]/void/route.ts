import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const voidSchema = z.object({
  reason: z.string().min(2, "Alasan pembatalan wajib diisi").default("Dibatalkan oleh pengguna"),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.transaction.findFirst({
    where: { id, workspaceId: session.workspace.id },
    include: { wallet: true, settlement: true },
  });
  if (!existing) return jsonError("Transaksi tidak ditemukan", 404);
  if (existing.isVoid) return jsonError("Transaksi sudah dibatalkan sebelumnya");
  if (existing.settlement) {
    return jsonError(
      "Transaksi ini berasal dari pencairan payout. Kelola melalui menu Payout & Piutang."
    );
  }

  let reason = "Dibatalkan oleh pengguna";
  try {
    const body = await request.json();
    const parsed = voidSchema.safeParse(body);
    if (parsed.success) reason = parsed.data.reason;
  } catch {
    // default reason
  }

  await prisma.$transaction(async (tx) => {
    const related = existing.transferPairId
      ? await tx.transaction.findMany({
          where: {
            workspaceId: session.workspace.id,
            transferPairId: existing.transferPairId,
            isVoid: false,
          },
          include: { wallet: true },
        })
      : [existing];

    for (const item of related) {
      const isInflow =
        item.type === "INCOME" ||
        item.type === "CAPITAL_IN" ||
        item.type === "TRANSFER_IN";

      const amount =
        item.wallet.currency === "USD" && item.originalCurrency === "USD"
          ? toDecimal(item.originalAmount)
          : toDecimal(item.baseAmountIdr);

      const rollbackDelta = isInflow ? amount.neg() : amount;

      await tx.transaction.update({
        where: { id: item.id },
        data: { isVoid: true, voidReason: reason },
      });

      const freshWallet = await tx.wallet.findUnique({ where: { id: item.walletId } });
      if (freshWallet) {
        await tx.wallet.update({
          where: { id: item.walletId },
          data: {
            currentBalance: toDecimal(freshWallet.currentBalance)
              .plus(rollbackDelta)
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }
    }
  });

  return NextResponse.json({ ok: true });
}
