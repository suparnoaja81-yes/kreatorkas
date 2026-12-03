import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateWalletSchema = z.object({
  name: z.string().min(2).optional(),
  bankName: z.string().optional().nullable(),
  accountLast4: z.string().max(8).optional().nullable(),
  isPrimaryPayout: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.wallet.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Dompet tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateWalletSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const wallet = await prisma.$transaction(async (tx) => {
    if (parsed.data.isPrimaryPayout) {
      await tx.wallet.updateMany({
        where: { workspaceId: session.workspace.id },
        data: { isPrimaryPayout: false },
      });
    }
    return tx.wallet.update({
      where: { id },
      data: parsed.data,
    });
  });

  return NextResponse.json(serializeDecimals({ wallet }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.wallet.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Dompet tidak ditemukan", 404);

  await prisma.wallet.update({
    where: { id },
    data: { isActive: false },
  });
  return NextResponse.json({ ok: true });
}
