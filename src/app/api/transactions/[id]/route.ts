import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";
import { normalizeTransactionAttachment } from "@/lib/attachment";

const updateTxSchema = z.object({
  walletId: z.string().min(1, "Dompet wajib dipilih"),
  type: z.enum(["INCOME", "EXPENSE", "CAPITAL_IN", "OWNER_SALARY", "OWNER_DRAW"]),
  categoryId: z.string().optional().nullable(),
  channelId: z.string().optional().nullable(),
  sampleProductId: z.string().optional().nullable(),
  originalAmount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  originalCurrency: z.enum(["IDR", "USD"]).optional(),
  exchangeRate: z.coerce.number().positive().optional(),
  transactionDate: z.string().optional(),
  description: z.string().min(2, "Deskripsi wajib diisi"),
  notes: z.string().optional().nullable(),
  attachmentUrl: z.string().optional().nullable(),
  adPlatform: z.string().optional().nullable(),
  adObjective: z.string().optional().nullable(),
});

export async function PATCH(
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

  if (!existing) {
    return jsonError("Transaksi tidak ditemukan", 404);
  }
  if (existing.isVoid) {
    return jsonError("Transaksi yang sudah dibatalkan (void) tidak dapat diedit");
  }
  if (existing.settlement) {
    return jsonError(
      "Transaksi hasil pencairan payout tidak dapat diedit langsung. Kelola melalui menu Payout & Piutang."
    );
  }
  if (existing.transferPairId) {
    return jsonError(
      "Transaksi transfer antar dompet tidak bisa diedit sebagian. Silakan Void lalu catat ulang transfer."
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Format request tidak valid");
  }

  const parsed = updateTxSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data transaksi tidak valid");
  }

  const data = parsed.data;
  const targetWallet = await prisma.wallet.findFirst({
    where: {
      id: data.walletId,
      workspaceId: session.workspace.id,
      ...(data.walletId !== existing.walletId ? { isActive: true } : {}),
    },
  });
  if (!targetWallet) {
    return jsonError("Dompet tujuan tidak ditemukan", 404);
  }

  const currency = data.originalCurrency || (existing.originalCurrency as "IDR" | "USD") || "IDR";
  const fx =
    currency === "USD"
      ? data.exchangeRate && data.exchangeRate > 1
        ? data.exchangeRate
        : Number(existing.exchangeRate) > 1
        ? Number(existing.exchangeRate)
        : Number(session.workspace.defaultUsdRate)
      : 1;

  const originalDec = toDecimal(data.originalAmount);
  const baseIdrDec = currency === "USD" ? originalDec.mul(toDecimal(fx)) : originalDec;

  // Compute old wallet delta (how existing transaction originally affected existing.walletId)
  const oldIsInflow = existing.type === "INCOME" || existing.type === "CAPITAL_IN";
  const oldWalletAmount =
    existing.wallet.currency === "USD" && existing.originalCurrency === "USD"
      ? toDecimal(existing.originalAmount)
      : toDecimal(existing.baseAmountIdr);
  const oldDelta = oldIsInflow ? oldWalletAmount : oldWalletAmount.neg();

  // Compute new wallet delta (how updated transaction affects targetWallet.id)
  const newIsInflow = data.type === "INCOME" || data.type === "CAPITAL_IN";
  const newWalletAmount =
    targetWallet.currency === "USD" && currency === "USD" ? originalDec : baseIdrDec;
  const newDelta = newIsInflow ? newWalletAmount : newWalletAmount.neg();

  // Determine attachmentUrl update safely:
  // - undefined or self-referential endpoint -> preserve existing attachmentUrl
  // - null or "" -> remove attachment
  // - new data: URL or upload URL -> replace attachment
  const selfEndpoint = `/api/transactions/${existing.id}/attachment`;
  let nextAttachmentUrl: string | null | undefined = undefined;
  if (data.attachmentUrl === null || data.attachmentUrl === "") {
    nextAttachmentUrl = null;
  } else if (
    typeof data.attachmentUrl === "string" &&
    data.attachmentUrl !== selfEndpoint
  ) {
    nextAttachmentUrl = data.attachmentUrl;
  }

  const isOwnerType =
    data.type === "CAPITAL_IN" ||
    data.type === "OWNER_SALARY" ||
    data.type === "OWNER_DRAW";

  const updated = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.update({
      where: { id: existing.id },
      data: {
        walletId: targetWallet.id,
        type: data.type,
        categoryId: isOwnerType ? null : data.categoryId || null,
        channelId: isOwnerType ? null : data.channelId || null,
        sampleProductId: data.type === "EXPENSE" ? data.sampleProductId || null : null,
        originalAmount: originalDec.toDecimalPlaces(2).toNumber(),
        originalCurrency: currency,
        exchangeRate: fx,
        baseAmountIdr: baseIdrDec.toDecimalPlaces(2).toNumber(),
        transactionDate: data.transactionDate
          ? new Date(data.transactionDate)
          : existing.transactionDate,
        description: data.description.trim(),
        notes: data.notes?.trim() || null,
        adPlatform: data.type === "EXPENSE" && data.adPlatform ? data.adPlatform : null,
        adObjective: data.type === "EXPENSE" ? data.adObjective?.trim() || null : null,
        ...(nextAttachmentUrl !== undefined ? { attachmentUrl: nextAttachmentUrl } : {}),
      },
      include: {
        wallet: true,
        category: true,
        channel: true,
        sampleProduct: true,
        settlement: true,
      },
    });

    if (existing.walletId === targetWallet.id) {
      const diff = newDelta.minus(oldDelta);
      if (!diff.isZero()) {
        const freshWallet = await tx.wallet.findUnique({ where: { id: targetWallet.id } });
        if (freshWallet) {
          await tx.wallet.update({
            where: { id: targetWallet.id },
            data: {
              currentBalance: toDecimal(freshWallet.currentBalance)
                .plus(diff)
                .toDecimalPlaces(2)
                .toNumber(),
            },
          });
        }
      }
    } else {
      const freshOldWallet = await tx.wallet.findUnique({ where: { id: existing.walletId } });
      if (freshOldWallet) {
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: {
            currentBalance: toDecimal(freshOldWallet.currentBalance)
              .minus(oldDelta)
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }

      const freshNewWallet = await tx.wallet.findUnique({ where: { id: targetWallet.id } });
      if (freshNewWallet) {
        await tx.wallet.update({
          where: { id: targetWallet.id },
          data: {
            currentBalance: toDecimal(freshNewWallet.currentBalance)
              .plus(newDelta)
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }
    }

    return transaction;
  });

  return NextResponse.json(
    serializeDecimals({
      transaction: normalizeTransactionAttachment(updated),
    })
  );
}
