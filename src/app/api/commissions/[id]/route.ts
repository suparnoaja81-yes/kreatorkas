import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateCommissionSchema = z.object({
  status: z.enum(["ESTIMATED", "VALIDATED", "READY_TO_WITHDRAW", "PAID", "VOID"]).optional(),
  validatedCommissionIdr: z.coerce.number().min(0).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.affiliateCommission.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Data komisi tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateCommissionSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const nextVal =
    parsed.data.validatedCommissionIdr !== undefined
      ? parsed.data.validatedCommissionIdr
      : parsed.data.status && parsed.data.status !== "ESTIMATED" && Number(existing.validatedCommissionIdr) === 0
      ? Number(existing.estimatedCommissionIdr)
      : undefined;

  const commission = await prisma.affiliateCommission.update({
    where: { id },
    data: {
      status: parsed.data.status,
      validatedCommissionIdr: nextVal,
    },
  });

  return NextResponse.json(serializeDecimals({ commission }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.affiliateCommission.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Data komisi tidak ditemukan", 404);

  await prisma.affiliateCommission.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
