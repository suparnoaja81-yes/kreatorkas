import { NextResponse } from "next/server";
import { requireAuth, serializeDecimals } from "@/lib/api";

export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;
  return NextResponse.json(serializeDecimals(session));
}
