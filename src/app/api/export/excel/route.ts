import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/api";
import { calculateSampleRoi, toDecimal } from "@/lib/money";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const wsId = session.workspace.id;
  const [wallets, transactions, payouts, samples, taxWithholdings] = await Promise.all([
    prisma.wallet.findMany({ where: { workspaceId: wsId, isActive: true } }),
    prisma.transaction.findMany({
      where: { workspaceId: wsId, isVoid: false },
      include: { wallet: true, category: true, channel: true, sampleProduct: true },
      orderBy: { transactionDate: "desc" },
    }),
    prisma.platformPayout.findMany({
      where: { workspaceId: wsId },
      include: { channel: true, affiliateAccount: true, settlement: { include: { wallet: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.sampleProduct.findMany({
      where: { workspaceId: wsId },
      include: {
        targetChannel: true,
        affiliateCommissions: { where: { status: { not: "VOID" } } },
        transactions: { where: { isVoid: false } },
      },
      orderBy: { acquiredAt: "desc" },
    }),
    prisma.taxWithholding.findMany({
      where: { workspaceId: wsId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "KreatorKas";
  wb.created = new Date();

  // Sheet 1: Ringkasan Dompet
  const wsWallets = wb.addWorksheet("Saldo Dompet");
  wsWallets.columns = [
    { header: "Nama Dompet", key: "name", width: 28 },
    { header: "Tipe", key: "type", width: 16 },
    { header: "Bank / Penyedia", key: "bank", width: 18 },
    { header: "Mata Uang", key: "currency", width: 12 },
    { header: "Saldo Saat Ini", key: "balance", width: 20 },
  ];
  for (const w of wallets) {
    wsWallets.addRow({
      name: w.name,
      type: w.walletType,
      bank: w.bankName || "-",
      currency: w.currency,
      balance: Number(w.currentBalance),
    });
  }

  // Sheet 2: Buku Kas Transaksi
  const wsTx = wb.addWorksheet("Buku Kas Transaksi");
  wsTx.columns = [
    { header: "Tanggal", key: "date", width: 14 },
    { header: "Tipe", key: "type", width: 15 },
    { header: "Deskripsi", key: "desc", width: 36 },
    { header: "Kategori", key: "cat", width: 28 },
    { header: "Dompet", key: "wallet", width: 24 },
    { header: "Channel", key: "channel", width: 22 },
    { header: "Nominal (IDR)", key: "amount", width: 18 },
    { header: "Catatan", key: "notes", width: 32 },
  ];
  for (const t of transactions) {
    wsTx.addRow({
      date: t.transactionDate.toISOString().slice(0, 10),
      type: t.type,
      desc: t.description,
      cat: t.category?.name || "-",
      wallet: t.wallet.name,
      channel: t.channel?.name || "-",
      amount: Number(t.baseAmountIdr),
      notes: t.notes || "",
    });
  }

  // Sheet 3: Piutang & Payout
  const wsPayout = wb.addWorksheet("Piutang & Payout");
  wsPayout.columns = [
    { header: "Judul", key: "title", width: 32 },
    { header: "Sumber", key: "source", width: 20 },
    { header: "Channel / Affiliate", key: "channel", width: 24 },
    { header: "Gross Asal", key: "gross", width: 16 },
    { header: "Mata Uang", key: "curr", width: 10 },
    { header: "Estimasi IDR", key: "estIdr", width: 18 },
    { header: "Cair Aktual IDR", key: "settledIdr", width: 18 },
    { header: "Status", key: "status", width: 18 },
    { header: "Est. Tanggal Cair", key: "expected", width: 16 },
  ];
  for (const p of payouts) {
    wsPayout.addRow({
      title: p.title,
      source: p.sourceType,
      channel: p.channel?.name || p.affiliateAccount?.accountName || "-",
      gross: Number(p.grossAmount),
      curr: p.currency,
      estIdr: Number(p.estimatedIdr),
      settledIdr: p.settledAllocatedIdr ? Number(p.settledAllocatedIdr) : 0,
      status: p.status,
      expected: p.expectedPayoutDate ? p.expectedPayoutDate.toISOString().slice(0, 10) : "-",
    });
  }

  // Sheet 4: Produk Sampel & ROI
  const wsSample = wb.addWorksheet("Sampel & ROI Affiliate");
  wsSample.columns = [
    { header: "Nama Produk", key: "name", width: 34 },
    { header: "Marketplace", key: "mp", width: 16 },
    { header: "Perolehan", key: "acq", width: 16 },
    { header: "Total Biaya (IDR)", key: "cost", width: 18 },
    { header: "Total Komisi + Preloved (IDR)", key: "ret", width: 24 },
    { header: "Net Profit (IDR)", key: "profit", width: 18 },
    { header: "ROI (%)", key: "roi", width: 14 },
    { header: "Status BEP", key: "bep", width: 16 },
    { header: "Status Fisik", key: "phys", width: 18 },
  ];
  for (const s of samples) {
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
    const r = calculateSampleRoi({
      acquisitionType: s.acquisitionType,
      purchaseCostIdr: s.purchaseCostIdr,
      shippingCostIdr: s.shippingCostIdr,
      adSpendIdr: ads,
      validatedCommissionIdr: comm,
      prelovedRecoveryIdr: s.prelovedRecoveryIdr,
    });
    wsSample.addRow({
      name: s.name,
      mp: s.marketplace,
      acq: s.acquisitionType,
      cost: r.totalCostIdr,
      ret: r.totalReturnIdr,
      profit: r.netProfitIdr,
      roi: r.roiPercent === null ? "FREE SAMPLE" : `${r.roiPercent}%`,
      bep: r.bepStatus,
      phys: s.status,
    });
  }

  // Sheet 5: Bukti Potong Pajak
  const wsTax = wb.addWorksheet("Bukti Potong Pajak");
  wsTax.columns = [
    { header: "Tahun Pajak", key: "year", width: 14 },
    { header: "Jenis Pajak", key: "type", width: 18 },
    { header: "Pemotong", key: "issuer", width: 30 },
    { header: "Bruto (IDR)", key: "gross", width: 18 },
    { header: "Pajak Dipotong (IDR)", key: "tax", width: 20 },
    { header: "Catatan", key: "notes", width: 36 },
  ];
  for (const tw of taxWithholdings) {
    wsTax.addRow({
      year: tw.taxYear,
      type: tw.taxType,
      issuer: tw.issuerName,
      gross: Number(tw.grossAmountIdr),
      tax: Number(tw.taxAmountIdr),
      notes: tw.notes || "",
    });
  }

  // Bold header rows
  for (const sheet of wb.worksheets) {
    sheet.getRow(1).font = { bold: true };
  }

  const buffer = await wb.xlsx.writeBuffer();
  const filename = `KreatorKas-Laporan-${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
