import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const createPayoutSchema = z.object({
  sourceType: z.enum([
    "META_MK",
    "SHOPEE_AFFILIATE",
    "TIKTOK_AFFILIATE",
    "YOUTUBE_ADSENSE",
    "ENDORSEMENT",
    "OTHER",
  ]),
  title: z.string().min(2, "Judul pencatatan payout wajib diisi"),
  payoutAccountId: z.string().optional().nullable(),
  channelId: z.string().optional().nullable(),
  affiliateAccountId: z.string().optional().nullable(),
  earningPeriodStart: z.string(),
  earningPeriodEnd: z.string(),
  grossAmount: z.coerce.number().positive("Nominal estimasi harus lebih dari 0"),
  currency: z.enum(["USD", "IDR"]).default("USD"),
  estimatedFxRate: z.coerce.number().positive().optional(),
  status: z
    .enum([
      "ESTIMATED",
      "PENDING_THRESHOLD",
      "READY_TO_WITHDRAW",
      "SCHEDULED",
      "ON_HOLD",
      "VOID",
    ])
    .default("ESTIMATED"),
  expectedPayoutDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const sourceType = searchParams.get("sourceType");

  const where: Record<string, unknown> = { workspaceId: session.workspace.id };
  if (status && status !== "ALL") where.status = status;
  if (sourceType && sourceType !== "ALL") where.sourceType = sourceType;

  const [payouts, payoutAccounts, settlements] = await Promise.all([
    prisma.platformPayout.findMany({
      where,
      include: {
        channel: true,
        payoutAccount: { include: { destinationWallet: true } },
        affiliateAccount: { include: { primaryBankWallet: true, fallbackEwallet: true } },
        settlement: { include: { wallet: true } },
      },
      orderBy: [{ status: "asc" }, { expectedPayoutDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.payoutAccount.findMany({
      where: { workspaceId: session.workspace.id, isActive: true },
      include: {
        destinationWallet: true,
        channels: { where: { isActive: true } },
        platformPayouts: {
          where: {
            status: { in: ["ESTIMATED", "PENDING_THRESHOLD", "SCHEDULED", "ON_HOLD"] },
          },
        },
      },
    }),
    prisma.payoutSettlement.findMany({
      where: { workspaceId: session.workspace.id },
      include: {
        wallet: true,
        platformPayouts: { include: { channel: true, affiliateAccount: true } },
      },
      orderBy: { settledAt: "desc" },
      take: 30,
    }),
  ]);

  const thresholdProgress = payoutAccounts.map((pa) => {
    const accumulated = pa.platformPayouts.reduce(
      (sum, p) => sum.plus(toDecimal(p.grossAmount)),
      toDecimal(0)
    );
    const threshold = toDecimal(pa.minThreshold);
    const percent = threshold.gt(0)
      ? Math.min(100, accumulated.div(threshold).mul(100).toDecimalPlaces(1).toNumber())
      : 100;
    return {
      id: pa.id,
      name: pa.name,
      provider: pa.provider,
      currency: pa.currency,
      minThreshold: threshold.toNumber(),
      defaultTaxRate: Number(pa.defaultTaxRate),
      destinationWalletName: pa.destinationWallet?.name || "Belum dipilih",
      accumulated: accumulated.toDecimalPlaces(2).toNumber(),
      percent,
      isReady: accumulated.gte(threshold),
      channelNames: pa.channels.map((c) => c.name),
    };
  });

  return NextResponse.json(
    serializeDecimals({ payouts, thresholdProgress, settlements })
  );
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createPayoutSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data payout tidak valid");
  }

  const data = parsed.data;
  const fx =
    data.currency === "USD"
      ? data.estimatedFxRate || Number(session.workspace.defaultUsdRate)
      : 1;
  const estimatedIdr = toDecimal(data.grossAmount).mul(toDecimal(fx)).toDecimalPlaces(2).toNumber();

  const payout = await prisma.$transaction(async (tx) => {
    const created = await tx.platformPayout.create({
      data: {
        workspaceId: session.workspace.id,
        sourceType: data.sourceType,
        title: data.title.trim(),
        payoutAccountId: data.payoutAccountId || null,
        channelId: data.channelId || null,
        affiliateAccountId: data.affiliateAccountId || null,
        earningPeriodStart: new Date(data.earningPeriodStart),
        earningPeriodEnd: new Date(data.earningPeriodEnd),
        grossAmount: data.grossAmount,
        currency: data.currency,
        estimatedFxRate: fx,
        estimatedIdr,
        status: data.status,
        expectedPayoutDate: data.expectedPayoutDate ? new Date(data.expectedPayoutDate) : null,
        notes: data.notes?.trim() || null,
      },
      include: { channel: true, payoutAccount: true, affiliateAccount: true },
    });

    if (
      data.sourceType === "TIKTOK_AFFILIATE" &&
      data.status === "READY_TO_WITHDRAW" &&
      data.affiliateAccountId
    ) {
      const aff = await tx.affiliateAccount.findUnique({
        where: { id: data.affiliateAccountId },
      });
      if (aff) {
        await tx.affiliateAccount.update({
          where: { id: aff.id },
          data: {
            withdrawableBalanceIdr: toDecimal(aff.withdrawableBalanceIdr)
              .plus(toDecimal(estimatedIdr))
              .toDecimalPlaces(2)
              .toNumber(),
          },
        });
      }
    }

    return created;
  });

  return NextResponse.json(serializeDecimals({ payout }), { status: 201 });
}
