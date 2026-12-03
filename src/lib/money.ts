import Decimal from "decimal.js";

export type NumericLike = Decimal | number | string | { toString(): string } | null | undefined;

export function toDecimal(value: NumericLike): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  try {
    return new Decimal(value.toString());
  } catch {
    return new Decimal(0);
  }
}

export function toNumber(value: NumericLike): number {
  return toDecimal(value).toNumber();
}

export function roundIdr(value: NumericLike): number {
  return toDecimal(value).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function round2(value: NumericLike): number {
  return toDecimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

export function formatIDR(value: NumericLike, options?: { compact?: boolean; showSign?: boolean }): string {
  const num = toNumber(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : options?.showSign && num > 0 ? "+" : "";

  if (options?.compact) {
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(".", ",")} jt`;
    }
    if (abs >= 1_000) {
      return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
    }
  }

  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(abs));

  return `${sign}Rp ${formatted}`;
}

export function formatUSD(value: NumericLike): string {
  const num = toNumber(value);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}$${formatted}`;
}

export function formatCurrency(value: NumericLike, currency: string = "IDR"): string {
  if (currency === "USD") return formatUSD(value);
  return formatIDR(value);
}

export function formatDateID(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateInput(date: Date | string | null | undefined): string {
  if (!date) return new Date().toISOString().slice(0, 10);
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function calculateSampleRoi(params: {
  acquisitionType: string;
  purchaseCostIdr: NumericLike;
  shippingCostIdr: NumericLike;
  adSpendIdr: NumericLike;
  validatedCommissionIdr: NumericLike;
  prelovedRecoveryIdr: NumericLike;
}) {
  const totalCost = toDecimal(params.purchaseCostIdr)
    .plus(toDecimal(params.shippingCostIdr))
    .plus(toDecimal(params.adSpendIdr));

  const totalReturn = toDecimal(params.validatedCommissionIdr).plus(
    toDecimal(params.prelovedRecoveryIdr)
  );

  const netProfit = totalReturn.minus(totalCost);

  if (params.acquisitionType === "FREE_SAMPLE" && totalCost.lte(0)) {
    return {
      totalCostIdr: 0,
      totalReturnIdr: roundIdr(totalReturn),
      netProfitIdr: roundIdr(netProfit),
      roiPercent: null as number | null,
      bepStatus: "FREE_SAMPLE" as const,
    };
  }

  const roiPercent = totalCost.gt(0)
    ? netProfit.div(totalCost).mul(100).toDecimalPlaces(1).toNumber()
    : 0;

  let bepStatus: "BEP_PROFIT" | "BELUM_BEP" | "BONCOS" | "FREE_SAMPLE" = "BELUM_BEP";
  if (netProfit.gte(0) && totalReturn.gt(0)) {
    bepStatus = "BEP_PROFIT";
  } else if (totalReturn.eq(0) && totalCost.gt(0)) {
    bepStatus = "BELUM_BEP";
  } else if (netProfit.lt(0)) {
    bepStatus = "BONCOS";
  }

  return {
    totalCostIdr: roundIdr(totalCost),
    totalReturnIdr: roundIdr(totalReturn),
    netProfitIdr: roundIdr(netProfit),
    roiPercent,
    bepStatus,
  };
}
