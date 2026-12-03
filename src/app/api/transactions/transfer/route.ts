import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const transferSchema = z.object({
  fromWalletId: z.string().min(1, "Dompet asal wajib dipilih"),
  toWalletId: z.string().min(1, "Dompet tujuan wajib dipilih"),
  amountIdr: z.coerce.number().positive("Nominal transfer harus lebih dari 0"),
  adminFeeIdr: z.coerce.number().min(0).default(0),
  transactionDate: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data transfer tidak valid");
  }

  const data = parsed.data;
  if (data.fromWalletId === data.toWalletId) {
    return jsonError("Dompet asal dan tujuan tidak boleh sama");
  }

  const [fromWallet, toWallet] = await Promise.all([
    prisma.wallet.findFirst({
      where: { id: data.fromWalletId, workspaceId: session.workspace.id, isActive: true },
    }),
    prisma.wallet.findFirst({
      where: { id: data.toWalletId, workspaceId: session.workspace.id, isActive: true },
    }),
  ]);

  if (!fromWallet || !toWallet) {
    return jsonError("Dompet asal atau tujuan tidak ditemukan", 404);
  }

  const pairId = crypto.randomUUID();
  const txDate = data.transactionDate ? new Date(data.transactionDate) : new Date();
  const amountDec = toDecimal(data.amountIdr);
  const feeDec = toDecimal(data.adminFeeIdr);

  const adminFeeCategory = await prisma.category.findFirst({
    where: {
      workspaceId: session.workspace.id,
      type: "EXPENSE",
      name: { contains: "Admin" },
    },
  });

  const result = await prisma.$transaction(async (tx) => {
    const outTx = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: fromWallet.id,
        transferPairId: pairId,
        type: "TRANSFER_OUT",
        originalAmount: amountDec.toNumber(),
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: amountDec.toNumber(),
        transactionDate: txDate,
        description: `Transfer ke ${toWallet.name}`,
        notes: data.notes?.trim() || null,
      },
    });

    const inTx = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: toWallet.id,
        transferPairId: pairId,
        type: "TRANSFER_IN",
        originalAmount: amountDec.toNumber(),
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: amountDec.toNumber(),
        transactionDate: txDate,
        description: `Transfer dari ${fromWallet.name}`,
        notes: data.notes?.trim() || null,
      },
    });

    if (feeDec.gt(0)) {
      await tx.transaction.create({
        data: {
          workspaceId: session.workspace.id,
          walletId: fromWallet.id,
          transferPairId: pairId,
          type: "EXPENSE",
          categoryId: adminFeeCategory?.id || null,
          originalAmount: feeDec.toNumber(),
          originalCurrency: "IDR",
          exchangeRate: 1,
          baseAmountIdr: feeDec.toNumber(),
          transactionDate: txDate,
          description: `Biaya admin transfer (${fromWallet.name} → ${toWallet.name})`,
        },
      });
    }

    const updatedFrom = await tx.wallet.update({
      where: { id: fromWallet.id },
      data: {
        currentBalance: toDecimal(fromWallet.currentBalance)
          .minus(amountDec)
          .minus(feeDec)
          .toDecimalPlaces(2)
          .toNumber(),
      },
    });

    const updatedTo = await tx.wallet.update({
      where: { id: toWallet.id },
      data: {
        currentBalance: toDecimal(toWallet.currentBalance)
          .plus(amountDec)
          .toDecimalPlaces(2)
          .toNumber(),
      },
    });

    return { outTx, inTx, fromWallet: updatedFrom, toWallet: updatedTo };
  });

  return NextResponse.json(serializeDecimals(result), { status: 201 });
}
