import { NextResponse } from "next/server";
import { jsonError, requireAuth } from "@/lib/api";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "application/pdf": "application/pdf",
};

const MAX_SIZE = 3 * 1024 * 1024; // 3MB (aman di bawah batas payload serverless Vercel)

function detectMimeFromFilename(filename: string): string | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return null;
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse || !session) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("File lampiran tidak ditemukan");
    }

    const normalizedMime =
      ALLOWED_TYPES[file.type.toLowerCase()] || detectMimeFromFilename(file.name);

    if (!normalizedMime) {
      return jsonError("Format file harus JPG, PNG, WebP, atau PDF");
    }
    if (file.size > MAX_SIZE) {
      return jsonError("Ukuran file maksimal 3 MB (foto besar otomatis dikompresi oleh aplikasi)");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${normalizedMime};base64,${buffer.toString("base64")}`;

    return NextResponse.json({
      url: dataUrl,
      mimeType: normalizedMime,
      name: file.name,
      size: file.size,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return jsonError("Gagal mengunggah lampiran", 500);
  }
}
