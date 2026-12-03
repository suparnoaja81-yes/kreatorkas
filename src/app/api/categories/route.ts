import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth, serializeDecimals } from "@/lib/api";

const createCategorySchema = z.object({
  name: z.string().min(2, "Nama kategori minimal 2 karakter"),
  type: z.enum(["INCOME", "EXPENSE"]),
  group: z.enum(["MONETIZATION", "AFFILIATE", "ENDORSEMENT", "RECOVERY", "COGS", "OPEX", "CAPEX", "FINANCING"]),
  color: z.string().default("#10b981"),
});

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const categories = await prisma.category.findMany({
    where: { workspaceId: session.workspace.id, isActive: true },
    orderBy: [{ type: "asc" }, { group: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(serializeDecimals({ categories }));
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const body = await request.json();
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Data kategori tidak valid");
  }

  const category = await prisma.category.create({
    data: {
      workspaceId: session.workspace.id,
      name: parsed.data.name.trim(),
      type: parsed.data.type,
      group: parsed.data.group,
      color: parsed.data.color,
      isSystem: false,
    },
  });

  return NextResponse.json(serializeDecimals({ category }), { status: 201 });
}
