import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api";
import { parseDataUrl } from "@/lib/attachment";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  const { id } = await context.params;
  const tx = await prisma.transaction.findFirst({
    where: { id, workspaceId: session.workspace.id },
    select: { id: true, description: true, attachmentUrl: true },
  });

  if (!tx || !tx.attachmentUrl) {
    return jsonError("Lampiran transaksi tidak ditemukan", 404);
  }

  const parsed = parseDataUrl(tx.attachmentUrl);
  if (parsed) {
    const buffer = Buffer.from(parsed.base64, "base64");
    const ext =
      parsed.mimeType === "image/png"
        ? "png"
        : parsed.mimeType === "image/webp"
        ? "webp"
        : parsed.mimeType === "application/pdf"
        ? "pdf"
        : "jpg";

    const safeName = tx.description
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .trim()
      .slice(0, 40) || "bukti-transaksi";

    const url = new URL(request.url);
    const isDownload = url.searchParams.get("download") === "1";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": parsed.mimeType,
        "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeName}.${ext}"`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Fallback for legacy relative (/uploads/...) or external URLs
  if (tx.attachmentUrl.startsWith("/")) {
    return NextResponse.redirect(new URL(tx.attachmentUrl, request.url));
  }
  return NextResponse.redirect(tx.attachmentUrl);
}
