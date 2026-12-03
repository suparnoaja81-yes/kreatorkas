import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createPayoutAccountSchema = z.object({
  provider: z.enum(["META", "ADSENSE", "OTHER"]).default("META"),
  name: z.string().min(2, "Nama akun payout minimal 2 karakter"),
  currency: z.enum(["USD", "IDR"]).default("USD"),
  minThreshold: z.coerce.number().min(0).default(100),
  defaultTaxRate: z.coerce.number().min(0).max(50).default(10),
  destinationWalletId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const payoutAccounts = await prisma.payoutAccount.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    include: {
      destinationWallet: true,
      channels: { where: { isActive: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(serializeDecimals({ payoutAccounts }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createPayoutAccountSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data akun payout tidak valid");
  }

  const payoutAccount = await prisma.payoutAccount.create({
    data: {
      workspaceId: session.workspace.id,
      provider: parsed.data.provider,
      name: parsed.data.name.trim(),
      currency: parsed.data.currency,
      minThreshold: parsed.data.minThreshold,
      defaultTaxRate: parsed.data.defaultTaxRate,
      destinationWalletId: parsed.data.destinationWalletId || null,
      notes: parsed.data.notes?.trim() || null,
    },
    include: { destinationWallet: true },
  });

  return NextResponse.json(serializeDecimals({ payoutAccount }), { status: 201 });
}
