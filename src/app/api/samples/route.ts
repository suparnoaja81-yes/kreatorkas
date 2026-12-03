import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { calculateSampleRoi, toDecimal } from "@/lib/money";

const createSampleSchema = z.object({
  name: z.string().min(2, "Nama produk sampel wajib diisi"),
  marketplace: z.enum(["SHOPEE", "TIKTOK_SHOP", "OTHER"]).default("SHOPEE"),
  acquisitionType: z.enum(["PURCHASED", "FREE_SAMPLE"]).default("PURCHASED"),
  productUrl: z.string().optional().nullable(),
  skuRef: z.string().optional().nullable(),
  niche: z.string().optional().nullable(),
  purchaseCostIdr: z.coerce.number().min(0).default(0),
  shippingCostIdr: z.coerce.number().min(0).default(0),
  targetChannelId: z.string().optional().nullable(),
  acquiredAt: z.string().optional(),
  notes: z.string().optional().nullable(),
  recordExpense: z.boolean().default(true),
  walletId: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const samples = await prisma.sampleProduct.findMany({
    where: { workspaceId: session.workspace.id },
    include: {
      targetChannel: true,
      affiliateCommissions: {
        where: { status: { not: "VOID" } },
        include: { affiliateAccount: true, channel: true },
      },
      transactions: {
        where: { isVoid: false },
        include: { category: true },
      },
    },
    orderBy: { acquiredAt: "desc" },
  });

  const enriched = samples.map((s) => {
    const estimatedCommissionIdr = s.affiliateCommissions.reduce(
      (sum, c) => sum.plus(toDecimal(c.estimatedCommissionIdr)),
      toDecimal(0)
    );
    const validatedCommissionIdr = s.affiliateCommissions.reduce(
      (sum, c) =>
        sum.plus(
          c.status === "ESTIMATED"
            ? toDecimal(c.validatedCommissionIdr)
            : toDecimal(c.validatedCommissionIdr || c.estimatedCommissionIdr)
        ),
      toDecimal(0)
    );

    const adSpendIdr = s.transactions
      .filter((t) => t.type === "EXPENSE" && t.adPlatform)
      .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));

    const roi = calculateSampleRoi({
      acquisitionType: s.acquisitionType,
      purchaseCostIdr: s.purchaseCostIdr,
      shippingCostIdr: s.shippingCostIdr,
      adSpendIdr,
      validatedCommissionIdr: validatedCommissionIdr.gt(0)
        ? validatedCommissionIdr
        : estimatedCommissionIdr,
      prelovedRecoveryIdr: s.prelovedRecoveryIdr,
    });

    return {
      ...s,
      metrics: {
        estimatedCommissionIdr: estimatedCommissionIdr.toNumber(),
        validatedCommissionIdr: validatedCommissionIdr.toNumber(),
        adSpendIdr: adSpendIdr.toNumber(),
        ...roi,
      },
    };
  });

  return NextResponse.json(serializeDecimals({ samples: enriched }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createSampleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data produk sampel tidak valid");
  }

  const data = parsed.data;
  const purchaseCost = data.acquisitionType === "FREE_SAMPLE" ? 0 : data.purchaseCostIdr;
  const totalOutflow = toDecimal(purchaseCost).plus(toDecimal(data.shippingCostIdr));

  const sampleCategory = await prisma.category.findFirst({
    where: {
      workspaceId: session.workspace.id,
      type: "EXPENSE",
      name: { contains: "Sampel" },
    },
  });

  const result = await prisma.$transaction(async (tx) => {
    const sample = await tx.sampleProduct.create({
      data: {
        workspaceId: session.workspace.id,
        name: data.name.trim(),
        marketplace: data.marketplace,
        acquisitionType: data.acquisitionType,
        productUrl: data.productUrl?.trim() || null,
        skuRef: data.skuRef?.trim() || null,
        niche: data.niche?.trim() || null,
        purchaseCostIdr: purchaseCost,
        shippingCostIdr: data.shippingCostIdr,
        targetChannelId: data.targetChannelId || null,
        acquiredAt: data.acquiredAt ? new Date(data.acquiredAt) : new Date(),
        notes: data.notes?.trim() || null,
      },
      include: { targetChannel: true },
    });

    if (data.recordExpense && data.walletId && totalOutflow.gt(0)) {
      const wallet = await tx.wallet.findFirst({
        where: { id: data.walletId, workspaceId: session.workspace.id, isActive: true },
      });
      if (wallet) {
        await tx.transaction.create({
          data: {
            workspaceId: session.workspace.id,
            walletId: wallet.id,
            type: "EXPENSE",
            categoryId: sampleCategory?.id || null,
            channelId: data.targetChannelId || null,
            sampleProductId: sample.id,
            originalAmount: totalOutflow.toNumber(),
            originalCurrency: "IDR",
            exchangeRate: 1,
            baseAmountIdr: totalOutflow.toNumber(),
            transactionDate: data.acquiredAt ? new Date(data.acquiredAt) : new Date(),
            description: `Beli Sampel (${data.marketplace === "TIKTOK_SHOP" ? "TikTok" : "Shopee"}): ${sample.name}`,
            notes: data.notes?.trim() || null,
          },
        });

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            currentBalance: toDecimal(wallet.currentBalance)
              .minus(totalOutflow)
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }
    }

    return sample;
  });

  return NextResponse.json(serializeDecimals({ sample: result }), { status: 201 });
}
