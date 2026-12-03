import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateChannelSchema = z.object({
  name: z.string().min(2).optional(),
  handle: z.string().optional().nullable(),
  niche: z.string().optional().nullable(),
  monetizationStatus: z
    .enum(["NOT_MONETIZED", "MK_ACTIVE", "ADSENSE_ACTIVE", "WARNING", "DEMONETIZED"])
    .optional(),
  payoutAccountId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.channel.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Channel tidak ditemukan", 404);

  const body = await request.json();
  const parsed = updateChannelSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data tidak valid");

  const channel = await prisma.channel.update({
    where: { id },
    data: parsed.data,
    include: { payoutAccount: true },
  });

  return NextResponse.json(serializeDecimals({ channel }));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  const { id } = await params;

  const existing = await prisma.channel.findFirst({
    where: { id, workspaceId: session.workspace.id },
  });
  if (!existing) return jsonError("Channel tidak ditemukan", 404);

  await prisma.channel.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json({ ok: true });
}
