import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, serializeDecimals } from "@/lib/api";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const wsId = session.workspace.id;
  const backup = await prisma.workspace.findUnique({
    where: { id: wsId },
    include: {
      wallets: true,
      payoutAccounts: true,
      channels: { include: { subIdMappings: true } },
      affiliateAccounts: { include: { subIdMappings: true } },
      categories: true,
      sampleProducts: true,
      platformPayouts: true,
      payoutSettlements: true,
      affiliateCommissions: true,
      transactions: true,
      subscriptions: true,
      fixedAssets: true,
      taxWithholdings: true,
      profitEnvelopes: true,
    },
  });

  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: "KreatorKas",
      version: "1.0",
      data: serializeDecimals(backup),
    },
    null,
    2
  );

  return new NextResponse(payload, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="KreatorKas-Backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
