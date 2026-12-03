import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const startParam = searchParams.get("startDate");
  const endParam = searchParams.get("endDate");
  const channelId = searchParams.get("channelId");

  const startDate = startParam
    ? new Date(startParam)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const endDate = endParam
    ? (() => {
        const d = new Date(endParam);
        d.setHours(23, 59, 59, 999);
        return d;
      })()
    : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const wsId = session.workspace.id;

  const [transactions, payouts, wallets, assets, taxWithholdings, envelopes] =
    await Promise.all([
      prisma.transaction.findMany({
        where: {
          workspaceId: wsId,
          isVoid: false,
          transactionDate: { gte: startDate, lte: endDate },
          ...(channelId && channelId !== "ALL" ? { channelId } : {}),
        },
        include: { category: true, wallet: true, channel: true },
        orderBy: { transactionDate: "desc" },
      }),
      prisma.platformPayout.findMany({
        where: {
          workspaceId: wsId,
          status: { not: "VOID" },
          ...(channelId && channelId !== "ALL" ? { channelId } : {}),
        },
        include: { channel: true, affiliateAccount: true },
      }),
      prisma.wallet.findMany({ where: { workspaceId: wsId, isActive: true } }),
      prisma.fixedAsset.findMany({ where: { workspaceId: wsId, status: "ACTIVE" } }),
      prisma.taxWithholding.findMany({
        where: { workspaceId: wsId },
        include: { settlement: { include: { wallet: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.profitEnvelope.findMany({ where: { workspaceId: wsId } }),
    ]);

  // 1. Profit & Loss — Cash Basis
  const incomeByCategory: Record<string, { name: string; group: string; amount: number }> = {};
  const expenseByCategory: Record<string, { name: string; group: string; amount: number }> = {};

  let cashIncomeTotal = toDecimal(0);
  let cashCogsTotal = toDecimal(0);
  let cashOpexTotal = toDecimal(0);
  let cashCapexTotal = toDecimal(0);
  let capitalInTotal = toDecimal(0);
  let ownerSalaryTotal = toDecimal(0);
  let ownerDrawTotal = toDecimal(0);

  for (const t of transactions) {
    const amt = toDecimal(t.baseAmountIdr);
    if (t.type === "INCOME") {
      cashIncomeTotal = cashIncomeTotal.plus(amt);
      const key = t.category?.name || "Pendapatan Lainnya";
      if (!incomeByCategory[key]) {
        incomeByCategory[key] = {
          name: key,
          group: t.category?.group || "MONETIZATION",
          amount: 0,
        };
      }
      incomeByCategory[key].amount += amt.toNumber();
    } else if (t.type === "EXPENSE") {
      const grp = t.category?.group || "OPEX";
      if (grp === "COGS") cashCogsTotal = cashCogsTotal.plus(amt);
      else if (grp === "CAPEX") cashCapexTotal = cashCapexTotal.plus(amt);
      else cashOpexTotal = cashOpexTotal.plus(amt);

      const key = t.category?.name || "Pengeluaran Lainnya";
      if (!expenseByCategory[key]) {
        expenseByCategory[key] = { name: key, group: grp, amount: 0 };
      }
      expenseByCategory[key].amount += amt.toNumber();
    } else if (t.type === "CAPITAL_IN") {
      capitalInTotal = capitalInTotal.plus(amt);
    } else if (t.type === "OWNER_SALARY") {
      ownerSalaryTotal = ownerSalaryTotal.plus(amt);
    } else if (t.type === "OWNER_DRAW") {
      ownerDrawTotal = ownerDrawTotal.plus(amt);
    }
  }

  const cashTotalExpense = cashCogsTotal.plus(cashOpexTotal).plus(cashCapexTotal);
  const cashNetProfit = cashIncomeTotal.minus(cashTotalExpense);

  // 2. Profit & Loss — Accrual Basis
  const periodPayouts = payouts.filter(
    (p) => p.earningPeriodEnd >= startDate && p.earningPeriodStart <= endDate
  );
  const accrualPayoutIncome = periodPayouts.reduce(
    (sum, p) =>
      sum.plus(
        p.status === "PAID" && p.settledAllocatedIdr
          ? toDecimal(p.settledAllocatedIdr)
          : toDecimal(p.estimatedIdr)
      ),
    toDecimal(0)
  );
  const periodMonths = Math.max(
    1,
    Math.round((endDate.getTime() - startDate.getTime()) / (30 * 86400000))
  );
  const depreciationExpense = assets
    .reduce((sum, a) => sum.plus(toDecimal(a.monthlyDepreciationIdr)), toDecimal(0))
    .mul(periodMonths);

  const accrualRevenue = accrualPayoutIncome.gt(cashIncomeTotal)
    ? accrualPayoutIncome
    : cashIncomeTotal;
  const accrualExpense = cashCogsTotal.plus(cashOpexTotal).plus(depreciationExpense);
  const accrualNetProfit = accrualRevenue.minus(accrualExpense);

  // 3. Cash Flow Statement
  const operatingCashFlow = cashIncomeTotal.minus(cashCogsTotal).minus(cashOpexTotal);
  const investingCashFlow = cashCapexTotal.neg();
  const financingCashFlow = capitalInTotal.minus(ownerSalaryTotal).minus(ownerDrawTotal);
  const netCashFlow = operatingCashFlow.plus(investingCashFlow).plus(financingCashFlow);

  // 4. Simplified Balance Sheet (as of today)
  const cashAssets = wallets
    .filter((w) => !w.isLiability)
    .reduce((sum, w) => sum.plus(toDecimal(w.currentBalance)), toDecimal(0));
  const pendingReceivables = payouts
    .filter((p) => p.status !== "PAID" && p.status !== "VOID")
    .reduce((sum, p) => sum.plus(toDecimal(p.estimatedIdr)), toDecimal(0));
  const gearBookValue = assets.reduce((sum, a) => {
    const monthsElapsed = Math.max(
      0,
      (now.getFullYear() - a.purchaseDate.getFullYear()) * 12 +
        (now.getMonth() - a.purchaseDate.getMonth())
    );
    const capped = Math.min(monthsElapsed, a.usefulLifeMonths);
    const bv = toDecimal(a.purchaseCostIdr).minus(
      toDecimal(a.monthlyDepreciationIdr).mul(capped)
    );
    const min = toDecimal(a.salvageValueIdr);
    return sum.plus(bv.lt(min) ? min : bv);
  }, toDecimal(0));
  const totalAssets = cashAssets.plus(pendingReceivables).plus(gearBookValue);

  const creditCardLiabilities = wallets
    .filter((w) => w.isLiability)
    .reduce((sum, w) => sum.plus(toDecimal(w.currentBalance).abs()), toDecimal(0));
  const taxReserveLiability = envelopes
    .filter((e) => e.code === "TAX_RESERVE")
    .reduce((sum, e) => sum.plus(toDecimal(e.allocatedBalanceIdr)), toDecimal(0));
  const totalLiabilities = creditCardLiabilities.plus(taxReserveLiability);
  const netEquity = totalAssets.minus(totalLiabilities);

  // 5. Tax Estimator
  const effectiveTaxPct =
    session.workspace.taxScheme === "UMKM_05"
      ? toDecimal(0.5)
      : toDecimal(session.workspace.customTaxRate);
  const estimatedTaxReserveIdr = cashIncomeTotal
    .mul(effectiveTaxPct)
    .div(100)
    .toDecimalPlaces(0);
  const totalTaxWithheldIdr = taxWithholdings.reduce(
    (sum, t) => sum.plus(toDecimal(t.taxAmountIdr)),
    toDecimal(0)
  );

  return NextResponse.json(
    serializeDecimals({
      period: { startDate, endDate },
      pnl: {
        cashBasis: {
          totalIncomeIdr: Math.round(cashIncomeTotal.toNumber()),
          cogsIdr: Math.round(cashCogsTotal.toNumber()),
          opexIdr: Math.round(cashOpexTotal.toNumber()),
          capexIdr: Math.round(cashCapexTotal.toNumber()),
          grossProfitIdr: Math.round(cashIncomeTotal.minus(cashCogsTotal).toNumber()),
          netProfitIdr: Math.round(cashNetProfit.toNumber()),
          incomeBreakdown: Object.values(incomeByCategory).sort((a, b) => b.amount - a.amount),
          expenseBreakdown: Object.values(expenseByCategory).sort((a, b) => b.amount - a.amount),
        },
        accrualBasis: {
          totalRevenueIdr: Math.round(accrualRevenue.toNumber()),
          cogsIdr: Math.round(cashCogsTotal.toNumber()),
          opexIdr: Math.round(cashOpexTotal.toNumber()),
          depreciationIdr: Math.round(depreciationExpense.toNumber()),
          netProfitIdr: Math.round(accrualNetProfit.toNumber()),
        },
      },
      cashFlow: {
        operatingIdr: Math.round(operatingCashFlow.toNumber()),
        investingIdr: Math.round(investingCashFlow.toNumber()),
        financingIdr: Math.round(financingCashFlow.toNumber()),
        capitalInIdr: Math.round(capitalInTotal.toNumber()),
        ownerSalaryIdr: Math.round(ownerSalaryTotal.toNumber()),
        ownerDrawIdr: Math.round(ownerDrawTotal.toNumber()),
        netCashFlowIdr: Math.round(netCashFlow.toNumber()),
      },
      balanceSheet: {
        cashAssetsIdr: Math.round(cashAssets.toNumber()),
        pendingReceivablesIdr: Math.round(pendingReceivables.toNumber()),
        gearBookValueIdr: Math.round(gearBookValue.toNumber()),
        totalAssetsIdr: Math.round(totalAssets.toNumber()),
        creditCardLiabilitiesIdr: Math.round(creditCardLiabilities.toNumber()),
        taxReserveLiabilityIdr: Math.round(taxReserveLiability.toNumber()),
        totalLiabilitiesIdr: Math.round(totalLiabilities.toNumber()),
        netEquityIdr: Math.round(netEquity.toNumber()),
      },
      tax: {
        scheme: session.workspace.taxScheme,
        effectiveRatePercent: effectiveTaxPct.toNumber(),
        estimatedTaxReserveIdr: estimatedTaxReserveIdr.toNumber(),
        totalTaxWithheldIdr: Math.round(totalTaxWithheldIdr.toNumber()),
        withholdings: taxWithholdings,
      },
    })
  );
}
