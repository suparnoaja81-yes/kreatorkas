import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

// POST /api/subscriptions/[id] => "1-Klik Catat Tagihan Bulan Ini"
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const sub = await prisma.subscription.findFirst({
    where: { id, workspaceId: session.workspace.id, isActive: true },
    include: { wallet: true },
  });
  if (!sub) return jsonError("Langganan tidak ditemukan", 404);

  const targetWallet =
    sub.wallet ||
    (await prisma.wallet.findFirst({
      where: { workspaceId: session.workspace.id, isActive: true },
      orderBy: { isPrimaryPayout: "desc" },
    }));
  if (!targetWallet) return jsonError("Belum ada dompet aktif untuk mencatat pembayaran");

  const fx = sub.currency === "USD" ? Number(session.workspace.defaultUsdRate) : 1;
  const amountIdr = toDecimal(sub.amount).mul(toDecimal(fx));

  const nextDate = new Date(sub.nextBillingDate);
  if (sub.billingCycle === "YEARLY") {
    nextDate.setFullYear(nextDate.getFullYear() + 1);
  } else {
    nextDate.setMonth(nextDate.getMonth() + 1);
  }

  const result = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: targetWallet.id,
        type: "EXPENSE",
        categoryId: sub.categoryId,
        originalAmount: Number(sub.amount),
        originalCurrency: sub.currency,
        exchangeRate: fx,
        baseAmountIdr: amountIdr.toDecimalPlaces(2).toNumber(),
        transactionDate: new Date(),
        description: `Tagihan Langganan: ${sub.name}`,
        notes: sub.notes,
      },
    });

    await tx.wallet.update({
      where: { id: targetWallet.id },
      data: {
        currentBalance: toDecimal(targetWallet.currentBalance)
          .minus(amountIdr)
          .toDecimalPlaces(2)
          .toNumber(),
      },
    });

    const updatedSub = await tx.subscription.update({
      where: { id: sub.id },
      data: { nextBillingDate: nextDate },
    });

    return { transaction, subscription: updatedSub };
  });

  return NextResponse.json(serializeDecimals(result));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const sub = await prisma.subscription.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!sub) return jsonError("Langganan tidak ditemukan", 404);

  await prisma.subscription.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
