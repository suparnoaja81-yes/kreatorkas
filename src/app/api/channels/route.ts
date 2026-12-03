import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createChannelSchema = z.object({
  platformType: z.enum(["FB_PRO", "FB_FANSPAGE", "INSTAGRAM", "TIKTOK", "YOUTUBE", "OTHER"]),
  name: z.string().min(2, "Nama channel minimal 2 karakter"),
  handle: z.string().optional().nullable(),
  niche: z.string().optional().nullable(),
  monetizationStatus: z
    .enum(["NOT_MONETIZED", "MK_ACTIVE", "ADSENSE_ACTIVE", "WARNING", "DEMONETIZED"])
    .default("NOT_MONETIZED"),
  payoutAccountId: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const channels = await prisma.channel.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    include: {
      payoutAccount: {
        include: { destinationWallet: true },
      },
      subIdMappings: {
        include: { affiliateAccount: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(serializeDecimals({ channels }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createChannelSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data channel tidak valid");
  }

  const channel = await prisma.channel.create({
    data: {
      workspaceId: session.workspace.id,
      platformType: parsed.data.platformType,
      name: parsed.data.name.trim(),
      handle: parsed.data.handle?.trim() || null,
      niche: parsed.data.niche?.trim() || null,
      monetizationStatus: parsed.data.monetizationStatus,
      payoutAccountId: parsed.data.payoutAccountId || null,
    },
    include: { payoutAccount: true },
  });

  return NextResponse.json(serializeDecimals({ channel }), { status: 201 });
}
