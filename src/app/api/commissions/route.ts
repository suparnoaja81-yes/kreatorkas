import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createCommissionSchema = z.object({
  affiliateAccountId: z.string().min(1, "Akun affiliate wajib dipilih"),
  channelId: z.string().optional().nullable(),
  sampleProductId: z.string().optional().nullable(),
  subId: z.string().optional().nullable(),
  productName: z.string().min(2, "Nama produk wajib diisi"),
  estimatedCommissionIdr: z.coerce.number().min(0),
  validatedCommissionIdr: z.coerce.number().min(0).default(0),
  status: z
    .enum(["ESTIMATED", "VALIDATED", "READY_TO_WITHDRAW", "PAID", "VOID"])
    .default("ESTIMATED"),
  orderDate: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const commissions = await prisma.affiliateCommission.findMany({
    where: { workspaceId: session.workspace.id },
    include: {
      affiliateAccount: true,
      channel: true,
      sampleProduct: true,
    },
    orderBy: { orderDate: "desc" },
    take: 200,
  });

  return NextResponse.json(serializeDecimals({ commissions }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createCommissionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data komisi tidak valid");
  }

  const data = parsed.data;
  const aff = await prisma.affiliateAccount.findFirst({
    where: { id: data.affiliateAccountId, workspaceId: session.workspace.id },
    include: { subIdMappings: true },
  });
  if (!aff) return jsonError("Akun affiliate tidak ditemukan", 404);

  // Auto-resolve channelId from Sub-ID if provided and channelId not explicitly picked
  let resolvedChannelId = data.channelId || null;
  if (!resolvedChannelId && data.subId) {
    const matched = aff.subIdMappings.find(
      (m) => m.subIdCode.toLowerCase() === data.subId!.trim().toLowerCase()
    );
    if (matched?.channelId) {
      resolvedChannelId = matched.channelId;
    }
  }

  const validatedAmt =
    data.status !== "ESTIMATED" && data.validatedCommissionIdr === 0
      ? data.estimatedCommissionIdr
      : data.validatedCommissionIdr;

  const commission = await prisma.affiliateCommission.create({
    data: {
      workspaceId: session.workspace.id,
      affiliateAccountId: aff.id,
      channelId: resolvedChannelId,
      sampleProductId: data.sampleProductId || null,
      subId: data.subId?.trim() || null,
      productName: data.productName.trim(),
      estimatedCommissionIdr: data.estimatedCommissionIdr,
      validatedCommissionIdr: validatedAmt,
      status: data.status,
      orderDate: data.orderDate ? new Date(data.orderDate) : new Date(),
      notes: data.notes?.trim() || null,
    },
    include: { affiliateAccount: true, channel: true, sampleProduct: true },
  });

  return NextResponse.json(serializeDecimals({ commission }), { status: 201 });
}
