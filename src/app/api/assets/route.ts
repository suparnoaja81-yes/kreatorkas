import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const createAssetSchema = z.object({
  name: z.string().min(2, "Nama aset/gear wajib diisi"),
  purchaseDate: z.string(),
  purchaseCostIdr: z.coerce.number().positive("Harga beli harus lebih dari 0"),
  salvageValueIdr: z.coerce.number().min(0).default(0),
  usefulLifeMonths: z.coerce.number().int().min(1).max(120).default(24),
  warrantyUntil: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  recordExpense: z.boolean().default(false),
  walletId: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const assets = await prisma.fixedAsset.findMany({
    where: { workspaceId: session.workspace.id },
    orderBy: { purchaseDate: "desc" },
  });

  const now = new Date();
  const enriched = assets.map((a) => {
    const monthsElapsed = Math.max(
      0,
      (now.getFullYear() - a.purchaseDate.getFullYear()) * 12 +
        (now.getMonth() - a.purchaseDate.getMonth())
    );
    const cappedMonths = Math.min(monthsElapsed, a.usefulLifeMonths);
    const accumulatedDep = toDecimal(a.monthlyDepreciationIdr).mul(cappedMonths);
    const bookValue = toDecimal(a.purchaseCostIdr).minus(accumulatedDep);
    const minVal = toDecimal(a.salvageValueIdr);
    const currentBookValueIdr = bookValue.lt(minVal) ? minVal : bookValue;

    return {
      ...a,
      monthsElapsed: cappedMonths,
      accumulatedDepreciationIdr: accumulatedDep.toDecimalPlaces(0).toNumber(),
      currentBookValueIdr: currentBookValueIdr.toDecimalPlaces(0).toNumber(),
    };
  });

  return NextResponse.json(serializeDecimals({ assets: enriched }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createAssetSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data aset tidak valid");
  }

  const data = parsed.data;
  const depBase = toDecimal(data.purchaseCostIdr).minus(toDecimal(data.salvageValueIdr));
  const monthlyDep = depBase.gt(0)
    ? depBase.div(data.usefulLifeMonths).toDecimalPlaces(2).toNumber()
    : 0;

  const capexCat = await prisma.category.findFirst({
    where: { workspaceId: session.workspace.id, type: "EXPENSE", group: "CAPEX" },
  });

  const asset = await prisma.$transaction(async (tx) => {
    const created = await tx.fixedAsset.create({
      data: {
        workspaceId: session.workspace.id,
        name: data.name.trim(),
        purchaseDate: new Date(data.purchaseDate),
        purchaseCostIdr: data.purchaseCostIdr,
        salvageValueIdr: data.salvageValueIdr,
        usefulLifeMonths: data.usefulLifeMonths,
        monthlyDepreciationIdr: monthlyDep,
        warrantyUntil: data.warrantyUntil ? new Date(data.warrantyUntil) : null,
        notes: data.notes?.trim() || null,
      },
    });

    if (data.recordExpense && data.walletId) {
      const wallet = await tx.wallet.findFirst({
        where: { id: data.walletId, workspaceId: session.workspace.id, isActive: true },
      });
      if (wallet) {
        await tx.transaction.create({
          data: {
            workspaceId: session.workspace.id,
            walletId: wallet.id,
            type: "EXPENSE",
            categoryId: capexCat?.id || null,
            originalAmount: data.purchaseCostIdr,
            originalCurrency: "IDR",
            exchangeRate: 1,
            baseAmountIdr: data.purchaseCostIdr,
            transactionDate: new Date(data.purchaseDate),
            description: `Beli Gear / Aset Produksi: ${created.name}`,
            notes: data.notes?.trim() || null,
          },
        });

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            currentBalance: toDecimal(wallet.currentBalance)
              .minus(toDecimal(data.purchaseCostIdr))
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }
    }

    return created;
  });

  return NextResponse.json(serializeDecimals({ asset }), { status: 201 });
}
