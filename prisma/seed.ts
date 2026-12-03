import { PrismaClient } from "@prisma/client";
import crypto from "crypto";
import { DEFAULT_CATEGORIES } from "../src/lib/constants";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: "owner@kreatorkas.id" },
  });

  if (existing) {
    console.log("Seed data sudah ada (owner@kreatorkas.id). Melewati seed.");
    return;
  }

  console.log("Membuat akun & data starter KreatorKas...");

  const user = await prisma.user.create({
    data: {
      email: "owner@kreatorkas.id",
      name: "Founder Kreator",
      passwordHash: hashPassword("kreator123"),
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Bisnis Konten & Affiliate",
      ownerId: user.id,
      baseCurrency: "IDR",
      defaultUsdRate: 16000,
      taxScheme: "UMKM_05",
      customTaxRate: 0.5,
    },
  });

  // 1. Default Categories
  const categoryMap: Record<string, string> = {};
  for (const cat of DEFAULT_CATEGORIES) {
    const created = await prisma.category.create({
      data: {
        workspaceId: workspace.id,
        name: cat.name,
        type: cat.type,
        group: cat.group,
        color: cat.color,
        isSystem: true,
      },
    });
    categoryMap[cat.name] = created.id;
  }

  // 2. Profit Envelopes
  await prisma.profitEnvelope.createMany({
    data: [
      {
        workspaceId: workspace.id,
        name: "Reinvestasi (Sampel & Ads)",
        code: "REINVEST",
        allocationPercent: 35,
        allocatedBalanceIdr: 2450000,
        color: "#3b82f6",
      },
      {
        workspaceId: workspace.id,
        name: "Gaji / Bagian Pemilik",
        code: "OWNER_PAY",
        allocationPercent: 30,
        allocatedBalanceIdr: 2100000,
        color: "#10b981",
      },
      {
        workspaceId: workspace.id,
        name: "Dana Darurat (Risiko Demonetisasi)",
        code: "EMERGENCY",
        allocationPercent: 25,
        allocatedBalanceIdr: 1750000,
        color: "#f59e0b",
      },
      {
        workspaceId: workspace.id,
        name: "Cadangan Pajak Tahunan",
        code: "TAX_RESERVE",
        allocationPercent: 10,
        allocatedBalanceIdr: 700000,
        color: "#ef4444",
      },
    ],
  });

  // 3. Multi-Dompet Bank Lokal & E-Wallet
  const bcaPayout = await prisma.wallet.create({
    data: {
      workspaceId: workspace.id,
      name: "Bank BCA Bisnis (Payout)",
      bankName: "BCA",
      accountLast4: "4821",
      walletType: "BANK_LOCAL",
      currency: "IDR",
      initialBalance: 5000000,
      currentBalance: 8368500,
      isPrimaryPayout: true,
    },
  });

  const jagoOps = await prisma.wallet.create({
    data: {
      workspaceId: workspace.id,
      name: "Bank Jago (Operasional & Ads)",
      bankName: "Bank Jago",
      accountLast4: "9012",
      walletType: "BANK_LOCAL",
      currency: "IDR",
      initialBalance: 2000000,
      currentBalance: 1415000,
    },
  });

  const shopeePay = await prisma.wallet.create({
    data: {
      workspaceId: workspace.id,
      name: "ShopeePay Bisnis",
      bankName: "ShopeePay",
      walletType: "EWALLET",
      currency: "IDR",
      initialBalance: 500000,
      currentBalance: 640000,
    },
  });

  // 4. Meta Payout Account (Bank Lokal, Threshold $100, W-8BEN 10%)
  const metaPayout = await prisma.payoutAccount.create({
    data: {
      workspaceId: workspace.id,
      provider: "META",
      name: "Meta Payout Utama (Transfer Bank BCA)",
      currency: "USD",
      minThreshold: 100,
      defaultTaxRate: 10,
      destinationWalletId: bcaPayout.id,
      notes: "Payout gabungan FB Pro & Fanspage langsung ke Bank BCA lokal (W-8BEN 10%).",
    },
  });

  // 5. Channels (FB Pro MK, Fanspage, plus target ekspansi IG, TikTok, YouTube)
  const fbPro = await prisma.channel.create({
    data: {
      workspaceId: workspace.id,
      platformType: "FB_PRO",
      name: "FB Pro Utama",
      handle: "fb.com/kreator.utama",
      niche: "Home Living & Gadget Harian",
      monetizationStatus: "MK_ACTIVE",
      payoutAccountId: metaPayout.id,
    },
  });

  const fanspage1 = await prisma.channel.create({
    data: {
      workspaceId: workspace.id,
      platformType: "FB_FANSPAGE",
      name: "Fanspage Racun Rumah Tangga",
      handle: "fb.com/racunrumahtangga",
      niche: "Peralatan Dapur & Rumah",
      monetizationStatus: "MK_ACTIVE",
      payoutAccountId: metaPayout.id,
    },
  });

  const igChannel = await prisma.channel.create({
    data: {
      workspaceId: workspace.id,
      platformType: "INSTAGRAM",
      name: "IG Reels Affiliate",
      handle: "@racun.harian.id",
      niche: "Home Living & Gadget",
      monetizationStatus: "NOT_MONETIZED",
    },
  });

  const tiktokChannel = await prisma.channel.create({
    data: {
      workspaceId: workspace.id,
      platformType: "TIKTOK",
      name: "TikTok Affiliate Utama",
      handle: "@racun.harian.tt",
      niche: "Home Living & Gadget",
      monetizationStatus: "NOT_MONETIZED",
    },
  });

  const ytChannel = await prisma.channel.create({
    data: {
      workspaceId: workspace.id,
      platformType: "YOUTUBE",
      name: "YouTube Shorts & Review",
      handle: "@RacunHarianYT",
      niche: "Review Produk & Tips",
      monetizationStatus: "NOT_MONETIZED",
    },
  });

  // 6. Affiliate Accounts: Shopee Affiliate & TikTok Shop Affiliate
  const shopeeAff = await prisma.affiliateAccount.create({
    data: {
      workspaceId: workspace.id,
      networkType: "SHOPEE",
      accountName: "Shopee Affiliate Utama",
      hasNpwp: true,
      defaultTaxRate: 2.5,
      primaryBankWalletId: bcaPayout.id,
      fallbackEwalletId: shopeePay.id,
      withdrawableBalanceIdr: 0,
    },
  });

  const tiktokAff = await prisma.affiliateAccount.create({
    data: {
      workspaceId: workspace.id,
      networkType: "TIKTOK_SHOP",
      accountName: "TikTok Shop Creator Affiliate",
      hasNpwp: true,
      defaultTaxRate: 0,
      primaryBankWalletId: bcaPayout.id,
      withdrawableBalanceIdr: 685000,
    },
  });

  // Sub-ID Mappings (Shopee Affiliate -> Channels)
  await prisma.subIdMapping.createMany({
    data: [
      { affiliateAccountId: shopeeAff.id, subIdCode: "fbpro", channelId: fbPro.id, label: "Link FB Pro Reels & Komentar" },
      { affiliateAccountId: shopeeAff.id, subIdCode: "fp_rumah", channelId: fanspage1.id, label: "Link Fanspage Rumah Tangga" },
      { affiliateAccountId: shopeeAff.id, subIdCode: "ig_bio", channelId: igChannel.id, label: "Link IG Story & Bio" },
      { affiliateAccountId: shopeeAff.id, subIdCode: "yt_short", channelId: ytChannel.id, label: "Link Deskripsi YouTube" },
    ],
  });

  // 7. Sample Products (Beli Sendiri Shopee & Free Sample TikTok)
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000);

  const sample1 = await prisma.sampleProduct.create({
    data: {
      workspaceId: workspace.id,
      name: "Chopper Listrik Mini Wireless 250ml",
      marketplace: "SHOPEE",
      acquisitionType: "PURCHASED",
      skuRef: "SHP-CHP-01",
      niche: "Peralatan Dapur",
      purchaseCostIdr: 135000,
      shippingCostIdr: 15000,
      status: "ACTIVE_FILMING",
      targetChannelId: fbPro.id,
      acquiredAt: daysAgo(18),
      notes: "Konten Reels tembus 120rb views di FB Pro & Fanspage.",
    },
  });

  const sample2 = await prisma.sampleProduct.create({
    data: {
      workspaceId: workspace.id,
      name: "Rak Bumbu Putar 360 Stainless",
      marketplace: "TIKTOK_SHOP",
      acquisitionType: "FREE_SAMPLE",
      skuRef: "TT-RAK-360",
      niche: "Peralatan Dapur",
      purchaseCostIdr: 0,
      shippingCostIdr: 0,
      status: "ACTIVE_FILMING",
      targetChannelId: tiktokChannel.id,
      acquiredAt: daysAgo(12),
      notes: "Dapat Free Sample dari seller TikTok Shop.",
    },
  });

  const sample3 = await prisma.sampleProduct.create({
    data: {
      workspaceId: workspace.id,
      name: "Vacuum Cleaner Portable Mobil & Sofa",
      marketplace: "SHOPEE",
      acquisitionType: "PURCHASED",
      skuRef: "SHP-VAC-09",
      niche: "Home Living",
      purchaseCostIdr: 265000,
      shippingCostIdr: 20000,
      status: "IN_STOCK",
      targetChannelId: fanspage1.id,
      acquiredAt: daysAgo(6),
      notes: "Baru tayang 2 konten, masih mengejar BEP.",
    },
  });

  // 8. Affiliate Commissions linked to Sample Products
  await prisma.affiliateCommission.createMany({
    data: [
      {
        workspaceId: workspace.id,
        affiliateAccountId: shopeeAff.id,
        channelId: fbPro.id,
        sampleProductId: sample1.id,
        subId: "fbpro",
        productName: sample1.name,
        estimatedCommissionIdr: 485000,
        validatedCommissionIdr: 460000,
        status: "PAID",
        orderDate: daysAgo(14),
      },
      {
        workspaceId: workspace.id,
        affiliateAccountId: shopeeAff.id,
        channelId: fanspage1.id,
        sampleProductId: sample1.id,
        subId: "fp_rumah",
        productName: sample1.name,
        estimatedCommissionIdr: 210000,
        validatedCommissionIdr: 195000,
        status: "VALIDATED",
        orderDate: daysAgo(7),
      },
      {
        workspaceId: workspace.id,
        affiliateAccountId: tiktokAff.id,
        channelId: tiktokChannel.id,
        sampleProductId: sample2.id,
        productName: sample2.name,
        estimatedCommissionIdr: 420000,
        validatedCommissionIdr: 390000,
        status: "READY_TO_WITHDRAW",
        orderDate: daysAgo(9),
      },
      {
        workspaceId: workspace.id,
        affiliateAccountId: shopeeAff.id,
        channelId: fanspage1.id,
        sampleProductId: sample3.id,
        subId: "fp_rumah",
        productName: sample3.name,
        estimatedCommissionIdr: 115000,
        validatedCommissionIdr: 95000,
        status: "ESTIMATED",
        orderDate: daysAgo(3),
      },
    ],
  });

  // 9. Historical Paid Settlement (Meta MK Bulan Lalu -> Bank BCA Lokal)
  const metaIncomeTx = await prisma.transaction.create({
    data: {
      workspaceId: workspace.id,
      walletId: bcaPayout.id,
      type: "INCOME",
      categoryId: categoryMap["Payout Meta MK (FB Pro / Fanspage)"],
      channelId: fbPro.id,
      originalAmount: 1923500,
      originalCurrency: "IDR",
      exchangeRate: 1,
      baseAmountIdr: 1923500,
      transactionDate: daysAgo(10),
      description: "Pencairan Meta MK (FB Pro + Fanspage) ke Bank BCA",
      notes: "Gross $145 | Pajak W-8BEN 10% ($14.50) | Biaya wire Rp 150.000 | Kurs efektif ~Rp 15.889",
    },
  });

  const metaSettlement = await prisma.payoutSettlement.create({
    data: {
      workspaceId: workspace.id,
      walletId: bcaPayout.id,
      settledAt: daysAgo(10),
      totalGrossOriginal: 145,
      currency: "USD",
      taxWithheldOriginal: 14.5,
      taxWithheldIdr: 232000,
      bankWireFeeIdr: 150000,
      netReceivedIdr: 1923500,
      effectiveFxRate: 15888.888889,
      fxGainLossIdr: -14500,
      bankReferenceNo: "WIRE-META-BCA-001",
      transactionId: metaIncomeTx.id,
    },
  });

  await prisma.taxWithholding.create({
    data: {
      workspaceId: workspace.id,
      settlementId: metaSettlement.id,
      taxType: "US_W8BEN",
      issuerName: "Meta Platforms Ireland / Inc.",
      taxYear: now.getFullYear(),
      grossAmountIdr: 2320000,
      taxAmountIdr: 232000,
      notes: "Potongan otomatis W-8BEN 10% pada payout MK bulan lalu.",
    },
  });

  await prisma.platformPayout.createMany({
    data: [
      {
        workspaceId: workspace.id,
        sourceType: "META_MK",
        title: "MK FB Pro — Bulan Lalu",
        payoutAccountId: metaPayout.id,
        channelId: fbPro.id,
        earningPeriodStart: daysAgo(45),
        earningPeriodEnd: daysAgo(16),
        grossAmount: 95,
        currency: "USD",
        estimatedFxRate: 16000,
        estimatedIdr: 1520000,
        status: "PAID",
        expectedPayoutDate: daysAgo(10),
        settlementId: metaSettlement.id,
        settledAllocatedIdr: 1260224,
      },
      {
        workspaceId: workspace.id,
        sourceType: "META_MK",
        title: "MK Fanspage Rumah Tangga — Bulan Lalu",
        payoutAccountId: metaPayout.id,
        channelId: fanspage1.id,
        earningPeriodStart: daysAgo(45),
        earningPeriodEnd: daysAgo(16),
        grossAmount: 50,
        currency: "USD",
        estimatedFxRate: 16000,
        estimatedIdr: 800000,
        status: "PAID",
        expectedPayoutDate: daysAgo(10),
        settlementId: metaSettlement.id,
        settledAllocatedIdr: 663276,
      },
      // Active Pending Payouts (Month Running)
      {
        workspaceId: workspace.id,
        sourceType: "META_MK",
        title: "MK FB Pro — Periode Berjalan",
        payoutAccountId: metaPayout.id,
        channelId: fbPro.id,
        earningPeriodStart: daysAgo(15),
        earningPeriodEnd: now,
        grossAmount: 78.5,
        currency: "USD",
        estimatedFxRate: 16000,
        estimatedIdr: 1256000,
        status: "SCHEDULED",
        expectedPayoutDate: daysAhead(18),
        notes: "Sudah tembus threshold $100 jika digabung dengan Fanspage.",
      },
      {
        workspaceId: workspace.id,
        sourceType: "META_MK",
        title: "MK Fanspage Rumah Tangga — Periode Berjalan",
        payoutAccountId: metaPayout.id,
        channelId: fanspage1.id,
        earningPeriodStart: daysAgo(15),
        earningPeriodEnd: now,
        grossAmount: 42.0,
        currency: "USD",
        estimatedFxRate: 16000,
        estimatedIdr: 672000,
        status: "SCHEDULED",
        expectedPayoutDate: daysAhead(18),
      },
      {
        workspaceId: workspace.id,
        sourceType: "SHOPEE_AFFILIATE",
        title: "Komisi Shopee Affiliate — Validasi Minggu Ini",
        affiliateAccountId: shopeeAff.id,
        channelId: fbPro.id,
        earningPeriodStart: daysAgo(14),
        earningPeriodEnd: now,
        grossAmount: 845000,
        currency: "IDR",
        estimatedFxRate: 1,
        estimatedIdr: 845000,
        status: "SCHEDULED",
        expectedPayoutDate: daysAhead(5),
        notes: "Estimasi cair otomatis ke Bank BCA (potong PPh 21 2,5%).",
      },
      {
        workspaceId: workspace.id,
        sourceType: "TIKTOK_AFFILIATE",
        title: "Saldo Komisi TikTok Shop Siap Tarik",
        affiliateAccountId: tiktokAff.id,
        channelId: tiktokChannel.id,
        earningPeriodStart: daysAgo(20),
        earningPeriodEnd: now,
        grossAmount: 685000,
        currency: "IDR",
        estimatedFxRate: 1,
        estimatedIdr: 685000,
        status: "READY_TO_WITHDRAW",
        expectedPayoutDate: daysAhead(1),
        notes: "Sudah melewati masa retur 7 hari, siap di-withdraw ke Bank BCA.",
      },
    ],
  });

  // 10. Sample Operational Transactions (Income & Expenses)
  await prisma.transaction.createMany({
    data: [
      {
        workspaceId: workspace.id,
        walletId: bcaPayout.id,
        type: "INCOME",
        categoryId: categoryMap["Komisi Shopee Affiliate"],
        channelId: fbPro.id,
        originalAmount: 1445000,
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: 1445000,
        transactionDate: daysAgo(8),
        description: "Pencairan Komisi Shopee Affiliate ke Bank BCA",
        notes: "Net setelah potongan PPh 21",
      },
      {
        workspaceId: workspace.id,
        walletId: shopeePay.id,
        type: "EXPENSE",
        categoryId: categoryMap["Pembelian Produk Sampel Affiliate"],
        channelId: fbPro.id,
        sampleProductId: sample1.id,
        originalAmount: 150000,
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: 150000,
        transactionDate: daysAgo(18),
        description: "Beli Sampel: Chopper Listrik Mini + Ongkir",
      },
      {
        workspaceId: workspace.id,
        walletId: jagoOps.id,
        type: "EXPENSE",
        categoryId: categoryMap["Pembelian Produk Sampel Affiliate"],
        channelId: fanspage1.id,
        sampleProductId: sample3.id,
        originalAmount: 285000,
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: 285000,
        transactionDate: daysAgo(6),
        description: "Beli Sampel: Vacuum Cleaner Portable + Ongkir",
      },
      {
        workspaceId: workspace.id,
        walletId: jagoOps.id,
        type: "EXPENSE",
        categoryId: categoryMap["Biaya Iklan / Boost (Meta / TikTok Ads)"],
        channelId: fbPro.id,
        sampleProductId: sample1.id,
        originalAmount: 180000,
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: 180000,
        transactionDate: daysAgo(11),
        description: "Boost Reels FB Pro — Konten Chopper Affiliate",
        adPlatform: "META_ADS",
        adObjective: "Traffic Affiliate",
      },
      {
        workspaceId: workspace.id,
        walletId: jagoOps.id,
        type: "EXPENSE",
        categoryId: categoryMap["Langganan Software & AI (CapCut/Canva/AI)"],
        originalAmount: 120000,
        originalCurrency: "IDR",
        exchangeRate: 1,
        baseAmountIdr: 120000,
        transactionDate: daysAgo(5),
        description: "Langganan CapCut Pro Bulanan",
      },
    ],
  });

  // 11. Subscriptions (Recurring SaaS / Internet)
  await prisma.subscription.createMany({
    data: [
      {
        workspaceId: workspace.id,
        name: "CapCut Pro",
        categoryId: categoryMap["Langganan Software & AI (CapCut/Canva/AI)"],
        walletId: jagoOps.id,
        amount: 120000,
        currency: "IDR",
        billingCycle: "MONTHLY",
        nextBillingDate: daysAhead(25),
      },
      {
        workspaceId: workspace.id,
        name: "Canva Pro",
        categoryId: categoryMap["Langganan Software & AI (CapCut/Canva/AI)"],
        walletId: jagoOps.id,
        amount: 95000,
        currency: "IDR",
        billingCycle: "MONTHLY",
        nextBillingDate: daysAhead(9),
      },
      {
        workspaceId: workspace.id,
        name: "Wi-Fi / Internet Studio",
        categoryId: categoryMap["Internet, Wi-Fi & Kuota Akun"],
        walletId: jagoOps.id,
        amount: 350000,
        currency: "IDR",
        billingCycle: "MONTHLY",
        nextBillingDate: daysAhead(12),
      },
    ],
  });

  // 12. Fixed Assets (Gear Produksi + Depresiasi)
  await prisma.fixedAsset.createMany({
    data: [
      {
        workspaceId: workspace.id,
        name: "Mic Wireless Dual Channel",
        purchaseDate: daysAgo(60),
        purchaseCostIdr: 1200000,
        salvageValueIdr: 200000,
        usefulLifeMonths: 24,
        monthlyDepreciationIdr: 41667,
        status: "ACTIVE",
        notes: "Dipakai syuting review produk affiliate",
      },
      {
        workspaceId: workspace.id,
        name: "Lighting Softbox + Tripod Studio",
        purchaseDate: daysAgo(45),
        purchaseCostIdr: 850000,
        salvageValueIdr: 130000,
        usefulLifeMonths: 24,
        monthlyDepreciationIdr: 30000,
        status: "ACTIVE",
      },
    ],
  });

  console.log("Seed KreatorKas selesai! Login default: owner@kreatorkas.id / kreator123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
