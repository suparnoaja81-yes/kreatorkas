import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  minThreshold: z.coerce.number().min(0).optional(),
  defaultTaxRate: z.coerce.number().min(0).max(50).optional(),
  destinationWalletId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.payoutAccount.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Akun payout tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const payoutAccount = await prisma.payoutAccount.update({
    where: { id },
    data: parsed.data,
    include: { destinationWallet: true },
  });
  return NextResponse.json(serializeDecimals({ payoutAccount }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.payoutAccount.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Akun payout tidak ditemukan", 404);

  await prisma.payoutAccount.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
