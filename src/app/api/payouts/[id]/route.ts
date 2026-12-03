import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const updatePayoutSchema = z.object({
  title: z.string().min(2).optional(),
  grossAmount: z.coerce.number().positive().optional(),
  estimatedFxRate: z.coerce.number().positive().optional(),
  status: z
    .enum([
      "ESTIMATED",
      "PENDING_THRESHOLD",
      "READY_TO_WITHDRAW",
      "SCHEDULED",
      "ON_HOLD",
      "VOID",
    ])
    .optional(),
  expectedPayoutDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.platformPayout.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Data payout tidak ditemukan", 404);
  if (existing.status === "PAID") {
    return jsonError("Payout yang sudah cair tidak dapat diedit langsung.");
  }

  const body = await request.json();
  const parsed = updatePayoutSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const nextGross =
    parsed.data.grossAmount !== undefined ? parsed.data.grossAmount : Number(existing.grossAmount);
  const nextFx =
    parsed.data.estimatedFxRate !== undefined
      ? parsed.data.estimatedFxRate
      : Number(existing.estimatedFxRate);
  const nextEstimatedIdr =
    existing.currency === "USD"
      ? toDecimal(nextGross).mul(toDecimal(nextFx)).toDecimalPlaces(2).toNumber()
      : nextGross;

  const updated = await prisma.platformPayout.update({
    where: { id },
    data: {
      title: parsed.data.title,
      grossAmount: nextGross,
      estimatedFxRate: nextFx,
      estimatedIdr: nextEstimatedIdr,
      status: parsed.data.status,
      expectedPayoutDate:
        parsed.data.expectedPayoutDate !== undefined
          ? parsed.data.expectedPayoutDate
            ? new Date(parsed.data.expectedPayoutDate)
            : null
          : undefined,
      notes: parsed.data.notes,
    },
    include: { channel: true, payoutAccount: true, affiliateAccount: true },
  });

  return NextResponse.json(serializeDecimals({ payout: updated }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.platformPayout.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Data payout tidak ditemukan", 404);
  if (existing.status === "PAID") {
    return jsonError("Payout yang sudah cair tidak dapat dihapus.");
  }

  await prisma.platformPayout.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
