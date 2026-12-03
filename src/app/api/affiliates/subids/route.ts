import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const subIdSchema = z.object({
  affiliateAccountId: z.string().min(1),
  subIdCode: z.string().min(1, "Kode Sub-ID wajib diisi").max(40),
  channelId: z.string().optional().nullable(),
  label: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = subIdSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data Sub-ID tidak valid");
  }

  const aff = await prisma.affiliateAccount.findFirst({
    where: { id: parsed.data.affiliateAccountId, workspaceId: session.workspace.id },
  });
  if (!aff) return jsonError("Akun affiliate tidak ditemukan", 404);

  const subIdCode = parsed.data.subIdCode.trim();
  const mapping = await prisma.subIdMapping.upsert({
    where: {
      affiliateAccountId_subIdCode: {
        affiliateAccountId: aff.id,
        subIdCode,
      },
    },
    update: {
      channelId: parsed.data.channelId || null,
      label: parsed.data.label?.trim() || null,
    },
    create: {
      affiliateAccountId: aff.id,
      subIdCode,
      channelId: parsed.data.channelId || null,
      label: parsed.data.label?.trim() || null,
    },
    include: { channel: true },
  });

  return NextResponse.json(serializeDecimals({ mapping }), { status: 201 });
}

export async function DELETE(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return jsonError("ID Sub-ID tidak ditemukan");

  const mapping = await prisma.subIdMapping.findFirst({
    where: { id, affiliateAccount: { workspaceId: session.workspace.id } },
  });
  if (!mapping) return jsonError("Pemetaan Sub-ID tidak ditemukan", 404);

  await prisma.subIdMapping.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
