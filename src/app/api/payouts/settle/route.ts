import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const settleSchema = z.object({
  payoutIds: z.array(z.string().min(1)).min(1, "Pilih minimal 1 payout untuk dicairkan"),
  walletId: z.string().min(1, "Rekening bank lokal / dompet tujuan wajib dipilih"),
  settledAt: z.string().optional(),
  taxWithheldOriginal: z.coerce.number().min(0).default(0),
  bankWireFeeIdr: z.coerce.number().min(0).default(0),
  netReceivedIdr: z.coerce.number().positive("Nominal IDR masuk rekening harus lebih dari 0"),
  bankReferenceNo: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = settleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data pencairan tidak valid");
  }

  const data = parsed.data;
  const [wallet, payouts] = await Promise.all([
    prisma.wallet.findFirst({
      where: { id: data.walletId, workspaceId: session.workspace.id, isActive: true },
    }),
    prisma.platformPayout.findMany({
      where: {
        id: { in: data.payoutIds },
        workspaceId: session.workspace.id,
        status: { notIn: ["PAID", "VOID"] },
      },
      include: { channel: true, affiliateAccount: true, payoutAccount: true },
    }),
  ]);

  if (!wallet) return jsonError("Rekening/dompet tujuan tidak ditemukan", 404);
  if (payouts.length !== data.payoutIds.length) {
    return jsonError("Sebagian payout tidak ditemukan atau sudah dicairkan/dibatalkan");
  }

  const currencies = new Set(payouts.map((p) => p.currency));
  if (currencies.size > 1) {
    return jsonError("Semua payout yang digabung dalam 1 transfer harus bermata uang sama");
  }

  const currency = payouts[0].currency;
  const totalGrossOrig = payouts.reduce(
    (sum, p) => sum.plus(toDecimal(p.grossAmount)),
    toDecimal(0)
  );
  const totalEstimatedIdr = payouts.reduce(
    (sum, p) => sum.plus(toDecimal(p.estimatedIdr)),
    toDecimal(0)
  );

  const taxOrig = toDecimal(data.taxWithheldOriginal);
  const wireFeeIdr = toDecimal(data.bankWireFeeIdr);
  const netReceivedIdr = toDecimal(data.netReceivedIdr);

  // Calculate effective FX rate & tax in IDR
  const netAfterTaxOrig = totalGrossOrig.minus(taxOrig);
  let effectiveFx = toDecimal(1);
  let taxWithheldIdr = taxOrig;

  if (currency === "USD") {
    effectiveFx = netAfterTaxOrig.gt(0)
      ? netReceivedIdr.plus(wireFeeIdr).div(netAfterTaxOrig)
      : toDecimal(session.workspace.defaultUsdRate);
    taxWithheldIdr = taxOrig.mul(effectiveFx);
  }

  const fxGainLossIdr =
    currency === "USD"
      ? netReceivedIdr.plus(wireFeeIdr).plus(taxWithheldIdr).minus(totalEstimatedIdr)
      : toDecimal(0);

  // Match appropriate income category
  const firstSource = payouts[0].sourceType;
  const categoryKeyword =
    firstSource === "META_MK"
      ? "Meta MK"
      : firstSource === "SHOPEE_AFFILIATE"
      ? "Shopee"
      : firstSource === "TIKTOK_AFFILIATE"
      ? "TikTok"
      : firstSource === "YOUTUBE_ADSENSE"
      ? "YouTube"
      : firstSource === "ENDORSEMENT"
      ? "Endorsement"
      : "Pendapatan";

  const incomeCategory = await prisma.category.findFirst({
    where: {
      workspaceId: session.workspace.id,
      type: "INCOME",
      name: { contains: categoryKeyword },
    },
  });

  const settledDate = data.settledAt ? new Date(data.settledAt) : new Date();
  const titleList = payouts.map((p) => p.channel?.name || p.affiliateAccount?.accountName || p.title);
  const description = `Pencairan ${titleList.join(" + ")} ke ${wallet.name}`;

  const result = await prisma.$transaction(async (tx) => {
    const incomeTx = await tx.transaction.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: wallet.id,
        type: "INCOME",
        categoryId: incomeCategory?.id || null,
        channelId: payouts.length === 1 ? payouts[0].channelId : null,
        originalAmount: netReceivedIdr.toDecimalPlaces(2).toNumber(),
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: netReceivedIdr.toDecimalPlaces(2).toNumber(),
        transactionDate: settledDate,
        description,
        notes: [
          `Gross: ${currency === "USD" ? `$${totalGrossOrig.toFixed(2)}` : `Rp ${totalGrossOrig.toFixed(0)}`}`,
          taxOrig.gt(0)
            ? `Pajak Potong: ${currency === "USD" ? `$${taxOrig.toFixed(2)}` : `Rp ${taxOrig.toFixed(0)}`}`
            : null,
          wireFeeIdr.gt(0) ? `Biaya Bank/Admin: Rp ${wireFeeIdr.toFixed(0)}` : null,
          currency === "USD" ? `Kurs Efektif: Rp ${effectiveFx.toFixed(0)}/USD` : null,
          data.bankReferenceNo ? `Ref: ${data.bankReferenceNo}` : null,
          data.notes?.trim() || null,
        ]
          .filter(Boolean)
          .join(" | "),
      },
    });

    const settlement = await tx.payoutSettlement.create({
      data: {
        workspaceId: session.workspace.id,
        walletId: wallet.id,
        settledAt: settledDate,
        totalGrossOriginal: totalGrossOrig.toDecimalPlaces(2).toNumber(),
        currency,
        taxWithheldOriginal: taxOrig.toDecimalPlaces(2).toNumber(),
        taxWithheldIdr: taxWithheldIdr.toDecimalPlaces(2).toNumber(),
        bankWireFeeIdr: wireFeeIdr.toDecimalPlaces(2).toNumber(),
        netReceivedIdr: netReceivedIdr.toDecimalPlaces(2).toNumber(),
        effectiveFxRate: effectiveFx.toDecimalPlaces(6).toNumber(),
        fxGainLossIdr: fxGainLossIdr.toDecimalPlaces(2).toNumber(),
        bankReferenceNo: data.bankReferenceNo?.trim() || null,
        notes: data.notes?.trim() || null,
        transactionId: incomeTx.id,
      },
    });

    // Split Settlement allocation across all selected payouts proportionally
    let allocatedRunning = toDecimal(0);
    for (let i = 0; i < payouts.length; i++) {
      const p = payouts[i];
      let allocated = toDecimal(0);
      if (i === payouts.length - 1) {
        allocated = netReceivedIdr.minus(allocatedRunning);
      } else {
        const ratio = totalGrossOrig.gt(0)
          ? toDecimal(p.grossAmount).div(totalGrossOrig)
          : toDecimal(1).div(payouts.length);
        allocated = netReceivedIdr.mul(ratio).toDecimalPlaces(2);
        allocatedRunning = allocatedRunning.plus(allocated);
      }

      await tx.platformPayout.update({
        where: { id: p.id },
        data: {
          status: "PAID",
          settlementId: settlement.id,
          settledAllocatedIdr: allocated.toDecimalPlaces(2).toNumber(),
        },
      });

      // Decrement TikTok withdrawable balance if TikTok Affiliate
      if (p.sourceType === "TIKTOK_AFFILIATE" && p.affiliateAccountId) {
        const aff = await tx.affiliateAccount.findUnique({
          where: { id: p.affiliateAccountId },
        });
        if (aff) {
          const remaining = toDecimal(aff.withdrawableBalanceIdr).minus(
            toDecimal(p.grossAmount)
          );
          await tx.affiliateAccount.update({
            where: { id: aff.id },
            data: {
              withdrawableBalanceIdr: remaining.lt(0)
                ? 0
                : remaining.toDecimalPlaces(2).toNumber(),
            },
          });
        }
      }
    }

    // Update destination Bank Lokal / E-Wallet balance
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        currentBalance: toDecimal(wallet.currentBalance)
          .plus(netReceivedIdr)
          .toDecimalPlaces(2)
          .toNumber(),
      },
    });

    // Archive Tax Withholding automatically if tax > 0
    if (taxWithheldIdr.gt(0)) {
      const taxType =
        firstSource === "META_MK" || firstSource === "YOUTUBE_ADSENSE"
          ? "US_W8BEN"
          : firstSource === "SHOPEE_AFFILIATE"
          ? "PPH_21_SHOPEE"
          : firstSource === "TIKTOK_AFFILIATE"
          ? "PPH_21_TIKTOK"
          : "PPH_21_BRAND";

      const issuerName =
        firstSource === "META_MK"
          ? "Meta Platforms"
          : firstSource === "SHOPEE_AFFILIATE"
          ? "PT Shopee International Indonesia"
          : firstSource === "TIKTOK_AFFILIATE"
          ? "TikTok Shop / Tokopedia"
          : firstSource === "YOUTUBE_ADSENSE"
          ? "Google Asia Pacific / AdSense"
          : "Brand / Agensi";

      await tx.taxWithholding.create({
        data: {
          workspaceId: session.workspace.id,
          settlementId: settlement.id,
          taxType,
          issuerName,
          taxYear: settledDate.getFullYear(),
          grossAmountIdr:
            currency === "USD"
              ? totalGrossOrig.mul(effectiveFx).toDecimalPlaces(2).toNumber()
              : totalGrossOrig.toDecimalPlaces(2).toNumber(),
          taxAmountIdr: taxWithheldIdr.toDecimalPlaces(2).toNumber(),
          notes: `Otomatis tercatat dari pencairan ${description}`,
        },
      });
    }

    return { settlement, transaction: incomeTx, wallet: updatedWallet };
  });

  return NextResponse.json(serializeDecimals(result), { status: 201 });
}
