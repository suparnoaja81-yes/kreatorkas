import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";
import { toDecimal } from "@/lib/money";

const allocateSchema = z.object({
  amountIdr: z.coerce.number().positive("Nominal laba yang dialokasikan harus lebih dari 0"),
});

const updatePercentsSchema = z.object({
  envelopes: z.array(
    z.object({
      id: z.string(),
      allocationPercent: z.coerce.number().min(0).max(100),
      allocatedBalanceIdr: z.coerce.number().min(0).optional(),
    })
  ),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const envelopes = await prisma.profitEnvelope.findMany({
    where: { workspaceId: session.workspace.id },
    orderBy: { allocationPercent: "desc" },
  });

  return NextResponse.json(serializeDecimals({ envelopes }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = allocateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Nominal tidak valid");
  }

  const envelopes = await prisma.profitEnvelope.findMany({
    where: { workspaceId: session.workspace.id },
  });
  const totalPct = envelopes.reduce(
    (sum, e) => sum.plus(toDecimal(e.allocationPercent)),
    toDecimal(0)
  );
  if (totalPct.lte(0)) return jsonError("Persentase alokasi belum diatur");

  const updated = await prisma.$transaction(
    envelopes.map((env) => {
      const share = toDecimal(parsed.data.amountIdr)
        .mul(toDecimal(env.allocationPercent))
        .div(totalPct)
        .toDecimalPlaces(0);
      return prisma.profitEnvelope.update({
        where: { id: env.id },
        data: {
          allocatedBalanceIdr: toDecimal(env.allocatedBalanceIdr)
            .plus(share)
            .toDecimalPlaces(2)
            .toNumber(),
        },
      });
    })
  );

  return NextResponse.json(serializeDecimals({ envelopes: updated }));
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = updatePercentsSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data alokasi tidak valid");

  const sumPct = parsed.data.envelopes.reduce((s, e) => s + e.allocationPercent, 0);
  if (Math.abs(sumPct - 100) > 0.1) {
    return jsonError(`Total persentase alokasi harus 100% (saat ini ${sumPct}%)`);
  }

  const updated = await prisma.$transaction(
    parsed.data.envelopes.map((e) =>
      prisma.profitEnvelope.update({
        where: { id: e.id },
        data: {
          allocationPercent: e.allocationPercent,
          ...(e.allocatedBalanceIdr !== undefined
            ? { allocatedBalanceIdr: e.allocatedBalanceIdr }
            : {}),
        },
      })
    )
  );

  return NextResponse.json(serializeDecimals({ envelopes: updated }));
}
