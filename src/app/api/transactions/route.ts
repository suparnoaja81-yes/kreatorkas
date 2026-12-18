import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";
import { normalizeTransactionAttachment } from "@/lib/attachment";

const createTxSchema = z.object({
  walletId: z.string().min(1, "Dompet wajib dipilih"),
  type: z.enum(["INCOME", "EXPENSE", "CAPITAL_IN", "OWNER_SALARY", "OWNER_DRAW"]),
  categoryId: z.string().optional().nullable(),
  channelId: z.string().optional().nullable(),
  sampleProductId: z.string().optional().nullable(),
  originalAmount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  originalCurrency: z.enum(["IDR", "USD"]).default("IDR"),
  exchangeRate: z.coerce.number().positive().default(1),
  transactionDate: z.string().optional(),
  description: z.string().min(2, "Deskripsi wajib diisi"),
  notes: z.string().optional().nullable(),
  attachmentUrl: z.string().optional().nullable(),
  adPlatform: z.string().optional().nullable(),
  adObjective: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const walletId = searchParams.get("walletId");
  const channelId = searchParams.get("channelId");
  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("search");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const includeVoid = searchParams.get("includeVoid") === "true";

  const where: Record<string, unknown> = {
    workspaceId: session.workspace.id,
  };
  if (!includeVoid) where.isVoid = false;
  if (type && type !== "ALL") where.type = type;
  if (walletId && walletId !== "ALL") where.walletId = walletId;
  if (channelId && channelId !== "ALL") where.channelId = channelId;
  if (categoryId && categoryId !== "ALL") where.categoryId = categoryId;
  if (search) {
    where.OR = [
      { description: { contains: search } },
      { notes: { contains: search } },
    ];
  }
  if (startDate || endDate) {
    const dateFilter: Record<string, Date> = {};
    if (startDate) dateFilter.gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }
    where.transactionDate = dateFilter;
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      wallet: true,
      category: true,
      channel: true,
      sampleProduct: true,
      settlement: true,
    },
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
    take: 250,
  });

  const normalizedTransactions = transactions.map((t) => normalizeTransactionAttachment(t));
  return NextResponse.json(serializeDecimals({ transactions: normalizedTransactions }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createTxSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data transaksi tidak valid");
  }

  const data = parsed.data;
  const wallet = await prisma.wallet.findFirst({
    where: { id: data.walletId, workspaceId: session.workspace.id, isActive: true },
  });
  if (!wallet) return jsonError("Dompet tidak ditemukan", 404);

  const fx =
    data.originalCurrency === "USD"
      ? data.exchangeRate > 1
        ? data.exchangeRate
        : Number(session.workspace.defaultUsdRate)
      : 1;

  const originalDec = toDecimal(data.originalAmount);
  const baseIdrDec =
    data.originalCurrency === "USD" ? originalDec.mul(toDecimal(fx)) : originalDec;

  const isInflow = data.type === "INCOME" || data.type === "CAPITAL_IN";
  const walletDelta =
    wallet.currency === "USD" && data.originalCurrency === "USD"
      ? isInflow
        ? originalDec
        : originalDec.neg()
      : isInflow
      ? baseIdrDec
      : baseIdrDec.neg();

  const result = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: wallet.id,
        type: data.type,
        categoryId: data.categoryId || null,
        channelId: data.channelId || null,
        sampleProductId: data.sampleProductId || null,
        originalAmount: originalDec.toNumber(),
        originalCurrency: data.originalCurrency,
        exchangeRate: fx,
        baseAmountIdr: baseIdrDec.toDecimalPlaces(2).toNumber(),
        transactionDate: data.transactionDate ? new Date(data.transactionDate) : new Date(),
        description: data.description.trim(),
        notes: data.notes?.trim() || null,
        attachmentUrl: data.attachmentUrl || null,
        adPlatform: data.adPlatform || null,
        adObjective: data.adObjective?.trim() || null,
      },
      include: {
        wallet: true,
        category: true,
        channel: true,
        sampleProduct: true,
      },
    });

    const newBalance = toDecimal(wallet.currentBalance).plus(walletDelta);
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: { currentBalance: newBalance.toDecimalPlaces(2).toNumber() },
    });

    return { transaction, wallet: updatedWallet };
  });

  return NextResponse.json(
    serializeDecimals({
      transaction: normalizeTransactionAttachment(result.transaction),
      wallet: result.wallet,
    }),
    { status: 201 }
  );
}
