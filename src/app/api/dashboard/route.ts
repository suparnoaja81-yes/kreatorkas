import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, serializeDecimals } from "@/lib/api";
import { calculateSampleRoi, toDecimal } from "@/lib/money";
import { PLATFORM_META } from "@/lib/constants";
import { normalizeTransactionAttachment } from "@/lib/attachment";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const wsId = session.workspace.id;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAhead = new Date(now.getTime() + 30 * 86400000);

  const [
    wallets,
    payoutAccounts,
    channels,
    affiliates,
    payouts,
    transactions,
    samples,
    commissions,
    subscriptions,
    assets,
    envelopes,
  ] = await Promise.all([
    prisma.wallet.findMany({ where: { workspaceId: wsId, isActive: true } }),
    prisma.payoutAccount.findMany({
      where: { workspaceId: wsId, isActive: true },
      include: {
        destinationWallet: true,
        channels: { where: { isActive: true } },
      },
    }),
    prisma.channel.findMany({ where: { workspaceId: wsId, isActive: true } }),
    prisma.affiliateAccount.findMany({ where: { workspaceId: wsId, isActive: true } }),
    prisma.platformPayout.findMany({
      where: { workspaceId: wsId },
      include: { channel: true, affiliateAccount: true, payoutAccount: true },
      orderBy: { expectedPayoutDate: "asc" },
    }),
    prisma.transaction.findMany({
      where: { workspaceId: wsId, isVoid: false },
      include: { category: true, channel: true, wallet: true },
      orderBy: { transactionDate: "desc" },
    }),
    prisma.sampleProduct.findMany({
      where: { workspaceId: wsId },
      include: {
        targetChannel: true,
        affiliateCommissions: { where: { status: { not: "VOID" } } },
        transactions: { where: { isVoid: false } },
      },
    }),
    prisma.affiliateCommission.findMany({
      where: { workspaceId: wsId, status: { not: "VOID" } },
      include: { affiliateAccount: true },
    }),
    prisma.subscription.findMany({ where: { workspaceId: wsId, isActive: true } }),
    prisma.fixedAsset.findMany({ where: { workspaceId: wsId, status: "ACTIVE" } }),
    prisma.profitEnvelope.findMany({ where: { workspaceId: wsId } }),
  ]);

  // 1. Total Real Cash (non-liability wallets)
  const totalCashIdr = wallets
    .filter((w) => !w.isLiability)
    .reduce((sum, w) => sum.plus(toDecimal(w.currentBalance)), toDecimal(0));

  const totalLiabilityIdr = wallets
    .filter((w) => w.isLiability)
    .reduce((sum, w) => sum.plus(toDecimal(w.currentBalance).abs()), toDecimal(0));

  // 2. Pending Payouts breakdown
  const pendingStatuses = new Set([
    "ESTIMATED",
    "PENDING_THRESHOLD",
    "READY_TO_WITHDRAW",
    "SCHEDULED",
    "ON_HOLD",
  ]);
  const pendingPayouts = payouts.filter((p) => pendingStatuses.has(p.status));
  const totalPendingIdr = pendingPayouts.reduce(
    (sum, p) => sum.plus(toDecimal(p.estimatedIdr)),
    toDecimal(0)
  );
  const totalReadyWithdrawIdr = pendingPayouts
    .filter((p) => p.status === "READY_TO_WITHDRAW" || p.status === "SCHEDULED")
    .reduce((sum, p) => sum.plus(toDecimal(p.estimatedIdr)), toDecimal(0));
  const totalOnHoldIdr = pendingPayouts
    .filter((p) => p.status === "ON_HOLD")
    .reduce((sum, p) => sum.plus(toDecimal(p.estimatedIdr)), toDecimal(0));

  // 3. Monthly Cash Basis & Accrual Basis Net Profit
  const monthTxs = transactions.filter((t) => t.transactionDate >= monthStart);
  const monthCashIncomeIdr = monthTxs
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));
  const monthCashExpenseIdr = monthTxs
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));
  const monthCashNetProfitIdr = monthCashIncomeIdr.minus(monthCashExpenseIdr);

  // Accrual income this month = payouts earned this month (non-VOID) + direct non-settlement income
  const monthEarnedPayoutsIdr = payouts
    .filter((p) => p.status !== "VOID" && p.earningPeriodEnd >= monthStart)
    .reduce(
      (sum, p) =>
        sum.plus(
          p.status === "PAID" && p.settledAllocatedIdr
            ? toDecimal(p.settledAllocatedIdr)
            : toDecimal(p.estimatedIdr)
        ),
      toDecimal(0)
    );
  const monthlyDepreciationIdr = assets.reduce(
    (sum, a) => sum.plus(toDecimal(a.monthlyDepreciationIdr)),
    toDecimal(0)
  );
  const monthAccrualExpenseIdr = monthTxs
    .filter((t) => t.type === "EXPENSE" && t.category?.group !== "CAPEX")
    .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0))
    .plus(monthlyDepreciationIdr);
  const monthAccrualIncomeIdr = monthEarnedPayoutsIdr.gt(monthCashIncomeIdr)
    ? monthEarnedPayoutsIdr
    : monthCashIncomeIdr;
  const monthAccrualNetProfitIdr = monthAccrualIncomeIdr.minus(monthAccrualExpenseIdr);

  // 4. Safe-to-Spend & Cash Runway
  const taxAndEmergencyReserved = envelopes
    .filter((e) => e.code === "TAX_RESERVE" || e.code === "EMERGENCY")
    .reduce((sum, e) => sum.plus(toDecimal(e.allocatedBalanceIdr)), toDecimal(0));

  const upcomingSubsIdr = subscriptions
    .filter((s) => s.nextBillingDate <= thirtyDaysAhead)
    .reduce((sum, s) => {
      const fx = s.currency === "USD" ? toDecimal(session.workspace.defaultUsdRate) : toDecimal(1);
      return sum.plus(toDecimal(s.amount).mul(fx));
    }, toDecimal(0));

  const safeToSpendIdr = totalCashIdr
    .minus(taxAndEmergencyReserved)
    .minus(upcomingSubsIdr);

  const monthlySubCost = subscriptions.reduce((sum, s) => {
    const fx = s.currency === "USD" ? toDecimal(session.workspace.defaultUsdRate) : toDecimal(1);
    const monthly = s.billingCycle === "YEARLY" ? toDecimal(s.amount).div(12) : toDecimal(s.amount);
    return sum.plus(monthly.mul(fx));
  }, toDecimal(0));
  const baselineMonthlyBurn = monthCashExpenseIdr.gt(monthlySubCost)
    ? monthCashExpenseIdr
    : monthlySubCost.gt(0)
    ? monthlySubCost
    : toDecimal(500000);
  const cashRunwayMonths = baselineMonthlyBurn.gt(0)
    ? totalCashIdr.div(baselineMonthlyBurn).toDecimalPlaces(1).toNumber()
    : 0;

  // 5. Threshold Progress (Meta Payout Accounts)
  const thresholdProgress = payoutAccounts.map((pa) => {
    const active = pendingPayouts.filter((p) => p.payoutAccountId === pa.id);
    const accumulated = active.reduce((s, p) => s.plus(toDecimal(p.grossAmount)), toDecimal(0));
    const min = toDecimal(pa.minThreshold);
    const percent = min.gt(0)
      ? Math.min(100, accumulated.div(min).mul(100).toDecimalPlaces(1).toNumber())
      : 100;
    return {
      id: pa.id,
      name: pa.name,
      currency: pa.currency,
      accumulated: accumulated.toDecimalPlaces(2).toNumber(),
      minThreshold: min.toNumber(),
      percent,
      isReady: accumulated.gte(min),
      destinationWalletName: pa.destinationWallet?.name || "Bank Lokal",
      channelNames: pa.channels.map((c) => c.name),
    };
  });

  // 6. Payout Calendar (next 30 days + overdue pending)
  const payoutCalendar = pendingPayouts
    .filter((p) => p.expectedPayoutDate !== null)
    .sort(
      (a, b) =>
        (a.expectedPayoutDate?.getTime() || 0) - (b.expectedPayoutDate?.getTime() || 0)
    )
    .slice(0, 8)
    .map((p) => ({
      id: p.id,
      title: p.title,
      sourceType: p.sourceType,
      status: p.status,
      grossAmount: Number(p.grossAmount),
      currency: p.currency,
      estimatedIdr: Number(p.estimatedIdr),
      expectedPayoutDate: p.expectedPayoutDate,
      channelName: p.channel?.name || p.affiliateAccount?.accountName || "-",
    }));

  // 7. 6-Month Cash Flow Trend
  const trendMap: Record<string, { month: string; income: number; expense: number; profit: number }> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d);
    trendMap[key] = { month: label, income: 0, expense: 0, profit: 0 };
  }
  for (const t of transactions) {
    if (t.transactionDate < sixMonthsAgo) continue;
    const key = `${t.transactionDate.getFullYear()}-${String(
      t.transactionDate.getMonth() + 1
    ).padStart(2, "0")}`;
    if (!trendMap[key]) continue;
    if (t.type === "INCOME") trendMap[key].income += Number(t.baseAmountIdr);
    if (t.type === "EXPENSE") trendMap[key].expense += Number(t.baseAmountIdr);
  }
  const cashFlowTrend = Object.values(trendMap).map((m) => ({
    ...m,
    income: Math.round(m.income),
    expense: Math.round(m.expense),
    profit: Math.round(m.income - m.expense),
  }));

  // 8. Profit & Revenue per Platform/Channel
  const channelStats = channels.map((ch) => {
    const chPayoutIncome = payouts
      .filter((p) => p.channelId === ch.id && p.status !== "VOID")
      .reduce(
        (sum, p) =>
          sum.plus(
            p.status === "PAID" && p.settledAllocatedIdr
              ? toDecimal(p.settledAllocatedIdr)
              : toDecimal(p.estimatedIdr)
          ),
        toDecimal(0)
      );
    const chCommissionIncome = commissions
      .filter((c) => c.channelId === ch.id)
      .reduce(
        (sum, c) =>
          sum.plus(
            toDecimal(c.validatedCommissionIdr).gt(0)
              ? toDecimal(c.validatedCommissionIdr)
              : toDecimal(c.estimatedCommissionIdr)
          ),
        toDecimal(0)
      );
    const chExpense = transactions
      .filter((t) => t.channelId === ch.id && t.type === "EXPENSE")
      .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));

    const totalRev = chPayoutIncome.plus(chCommissionIncome);
    return {
      id: ch.id,
      name: ch.name,
      platformType: ch.platformType,
      platformLabel: PLATFORM_META[ch.platformType]?.shortLabel || ch.platformType,
      color: PLATFORM_META[ch.platformType]?.color || "#64748b",
      monetizationStatus: ch.monetizationStatus,
      revenueIdr: Math.round(totalRev.toNumber()),
      expenseIdr: Math.round(chExpense.toNumber()),
      netProfitIdr: Math.round(totalRev.minus(chExpense).toNumber()),
    };
  });

  // 9. Shopee Affiliate vs TikTok Shop Affiliate Comparison
  const shopeeComm = commissions
    .filter((c) => c.affiliateAccount.networkType === "SHOPEE")
    .reduce(
      (sum, c) =>
        sum.plus(
          toDecimal(c.validatedCommissionIdr).gt(0)
            ? toDecimal(c.validatedCommissionIdr)
            : toDecimal(c.estimatedCommissionIdr)
        ),
      toDecimal(0)
    );
  const tiktokComm = commissions
    .filter((c) => c.affiliateAccount.networkType === "TIKTOK_SHOP")
    .reduce(
      (sum, c) =>
        sum.plus(
          toDecimal(c.validatedCommissionIdr).gt(0)
            ? toDecimal(c.validatedCommissionIdr)
            : toDecimal(c.estimatedCommissionIdr)
        ),
      toDecimal(0)
    );
  const shopeePending = pendingPayouts
    .filter((p) => p.sourceType === "SHOPEE_AFFILIATE")
    .reduce((sum, p) => sum.plus(toDecimal(p.estimatedIdr)), toDecimal(0));
  const tiktokWithdrawable = affiliates
    .filter((a) => a.networkType === "TIKTOK_SHOP")
    .reduce((sum, a) => sum.plus(toDecimal(a.withdrawableBalanceIdr)), toDecimal(0));

  // 10. Top Sample Products by ROI
  const sampleHighlights = samples
    .map((s) => {
      const comm = s.affiliateCommissions.reduce(
        (sum, c) =>
          sum.plus(
            toDecimal(c.validatedCommissionIdr).gt(0)
              ? toDecimal(c.validatedCommissionIdr)
              : toDecimal(c.estimatedCommissionIdr)
          ),
        toDecimal(0)
      );
      const ads = s.transactions
        .filter((t) => t.type === "EXPENSE" && t.adPlatform)
        .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));

      const roi = calculateSampleRoi({
        acquisitionType: s.acquisitionType,
        purchaseCostIdr: s.purchaseCostIdr,
        shippingCostIdr: s.shippingCostIdr,
        adSpendIdr: ads,
        validatedCommissionIdr: comm,
        prelovedRecoveryIdr: s.prelovedRecoveryIdr,
      });

      return {
        id: s.id,
        name: s.name,
        marketplace: s.marketplace,
        acquisitionType: s.acquisitionType,
        status: s.status,
        ...roi,
      };
    })
    .sort((a, b) => b.netProfitIdr - a.netProfitIdr)
    .slice(0, 6);

  // 11. Ads Efficiency (ROAS / MER)
  const totalAdSpendIdr = transactions
    .filter((t) => t.type === "EXPENSE" && t.adPlatform)
    .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));
  const totalAllRevenueIdr = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum.plus(toDecimal(t.baseAmountIdr)), toDecimal(0));
  const merRatio = totalAdSpendIdr.gt(0)
    ? totalAllRevenueIdr.div(totalAdSpendIdr).toDecimalPlaces(2).toNumber()
    : null;

  return NextResponse.json(
    serializeDecimals({
      workspace: session.workspace,
      summary: {
        totalCashIdr: Math.round(totalCashIdr.toNumber()),
        totalLiabilityIdr: Math.round(totalLiabilityIdr.toNumber()),
        totalPendingIdr: Math.round(totalPendingIdr.toNumber()),
        totalReadyWithdrawIdr: Math.round(totalReadyWithdrawIdr.toNumber()),
        totalOnHoldIdr: Math.round(totalOnHoldIdr.toNumber()),
        monthCashIncomeIdr: Math.round(monthCashIncomeIdr.toNumber()),
        monthCashExpenseIdr: Math.round(monthCashExpenseIdr.toNumber()),
        monthCashNetProfitIdr: Math.round(monthCashNetProfitIdr.toNumber()),
        monthAccrualIncomeIdr: Math.round(monthAccrualIncomeIdr.toNumber()),
        monthAccrualExpenseIdr: Math.round(monthAccrualExpenseIdr.toNumber()),
        monthAccrualNetProfitIdr: Math.round(monthAccrualNetProfitIdr.toNumber()),
        safeToSpendIdr: Math.round(safeToSpendIdr.toNumber()),
        cashRunwayMonths,
        totalAdSpendIdr: Math.round(totalAdSpendIdr.toNumber()),
        merRatio,
      },
      wallets,
      thresholdProgress,
      payoutCalendar,
      cashFlowTrend,
      channelStats,
      affiliateComparison: {
        shopee: {
          commissionIdr: Math.round(shopeeComm.toNumber()),
          pendingPayoutIdr: Math.round(shopeePending.toNumber()),
        },
        tiktokShop: {
          commissionIdr: Math.round(tiktokComm.toNumber()),
          withdrawableIdr: Math.round(tiktokWithdrawable.toNumber()),
        },
      },
      sampleHighlights,
      envelopes,
      recentTransactions: transactions.slice(0, 8).map((t) => normalizeTransactionAttachment(t)),
    })
  );
}
