import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const updateSampleSchema = z.object({
  status: z
    .enum(["ACTIVE_FILMING", "IN_STOCK", "SOLD_PRELOVED", "PERSONAL_USE", "DISPOSED"])
    .optional(),
  prelovedSaleAmountIdr: z.coerce.number().min(0).optional(),
  walletId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.sampleProduct.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Produk sampel tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateSampleSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const data = parsed.data;
  const recoveryCat = await prisma.category.findFirst({
    where: {
      workspaceId: session.workspace.id,
      type: "INCOME",
      group: "RECOVERY",
    },
  });

  const sample = await prisma.$transaction(async (tx) => {
    let nextRecovery = toDecimal(existing.prelovedRecoveryIdr);

    if (
      data.status === "SOLD_PRELOVED" &&
      data.prelovedSaleAmountIdr &&
      data.prelovedSaleAmountIdr > 0
    ) {
      const saleDec = toDecimal(data.prelovedSaleAmountIdr);
      nextRecovery = nextRecovery.plus(saleDec);

      if (data.walletId) {
        const wallet = await tx.wallet.findFirst({
          where: { id: data.walletId, workspaceId: session.workspace.id, isActive: true },
        });
        if (wallet) {
          await tx.transaction.create({
            data: {
              workspaceId: session.workspace.id,
              walletId: wallet.id,
              type: "INCOME",
              categoryId: recoveryCat?.id || null,
              channelId: existing.targetChannelId,
              sampleProductId: existing.id,
              originalAmount: saleDec.toNumber(),
              originalCurrency: "IDR",
              exchangeRate: 1,
              baseAmountIdr: saleDec.toNumber(),
              transactionDate: new Date(),
              description: `Jual Preloved Sampel: ${existing.name}`,
              notes: "Pemulihan biaya sampel produk affiliate",
            },
          });

          await tx.wallet.update({
            where: { id: wallet.id },
            data: {
              currentBalance: toDecimal(wallet.currentBalance)
                .plus(saleDec)
                .toDecimalPlaces(2)
                .toNumber(),
            },
          });
        }
      }
    }

    return tx.sampleProduct.update({
      where: { id },
      data: {
        status: data.status,
        prelovedRecoveryIdr: nextRecovery.toDecimalPlaces(2).toNumber(),
        notes: data.notes !== undefined ? data.notes : undefined,
      },
    });
  });

  return NextResponse.json(serializeDecimals({ sample }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.sampleProduct.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Produk sampel tidak ditemukan", 404);

  await prisma.sampleProduct.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
