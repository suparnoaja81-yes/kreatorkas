import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const updateWorkspaceSchema = z.object({
  name: z.string().min(2).optional(),
  defaultUsdRate: z.coerce.number().positive().optional(),
  taxScheme: z.enum(["UMKM_05", "CUSTOM"]).optional(),
  customTaxRate: z.coerce.number().min(0).max(50).optional(),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  return NextResponse.json(serializeDecimals({ workspace: session.workspace }));
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success) return jsonError("Data pengaturan tidak valid");

  const workspace = await prisma.workspace.update({
    where: { id: session.workspace.id },
    data: parsed.data,
  });

  return NextResponse.json(serializeDecimals({ workspace }));
}
