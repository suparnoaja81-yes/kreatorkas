import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createSubSchema = z.object({
  name: z.string().min(2, "Nama langganan wajib diisi"),
  categoryId: z.string().optional().nullable(),
  walletId: z.string().optional().nullable(),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  currency: z.enum(["IDR", "USD"]).default("IDR"),
  billingCycle: z.enum(["MONTHLY", "YEARLY"]).default("MONTHLY"),
  nextBillingDate: z.string(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const subscriptions = await prisma.subscription.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    include: { category: true, wallet: true },
    orderBy: { nextBillingDate: "asc" },
  });

  return NextResponse.json(serializeDecimals({ subscriptions }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createSubSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data langganan tidak valid");
  }

  const sub = await prisma.subscription.create({
    data: {
      workspaceId: session.workspace.id,
      name: parsed.data.name.trim(),
      categoryId: parsed.data.categoryId || null,
      walletId: parsed.data.walletId || null,
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      billingCycle: parsed.data.billingCycle,
      nextBillingDate: new Date(parsed.data.nextBillingDate),
      notes: parsed.data.notes?.trim() || null,
    },
    include: { category: true, wallet: true },
  });

  return NextResponse.json(serializeDecimals({ subscription: sub }), { status: 201 });
}
