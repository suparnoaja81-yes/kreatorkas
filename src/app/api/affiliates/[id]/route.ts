import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateAffSchema = z.object({
  accountName: z.string().min(2).optional(),
  hasNpwp: z.boolean().optional(),
  defaultTaxRate: z.coerce.number().min(0).max(30).optional(),
  primaryBankWalletId: z.string().optional().nullable(),
  fallbackEwalletId: z.string().optional().nullable(),
  withdrawableBalanceIdr: z.coerce.number().min(0).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.affiliateAccount.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Akun affiliate tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateAffSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const affiliate = await prisma.affiliateAccount.update({
    where: { id },
    data: parsed.data,
  });
  return NextResponse.json(serializeDecimals({ affiliate }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.affiliateAccount.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Akun affiliate tidak ditemukan", 404);

  await prisma.affiliateAccount.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
