export type AttachmentKind = "image" | "pdf" | "file";

export interface ParsedDataUrl {
  mimeType: string;
  base64: string;
}

const DATA_URL_REGEX = /^data:([a-zA-Z0-9.+/-]+);base64,([A-Za-z0-9+/=]+)$/;

export function parseDataUrl(value: string | null | undefined): ParsedDataUrl | null {
  if (!value || !value.startsWith("data:")) return null;
  const match = value.match(DATA_URL_REGEX);
  if (!match) return null;
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2],
  };
}

export function detectAttachmentKind(
  url: string | null | undefined,
  mimeType?: string | null
): AttachmentKind {
  const mime = (mimeType || "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf") return "pdf";

  if (!url) return "file";
  const parsed = parseDataUrl(url);
  if (parsed) {
    if (parsed.mimeType.startsWith("image/")) return "image";
    if (parsed.mimeType === "application/pdf") return "pdf";
    return "file";
  }

  const clean = url.split("?")[0].toLowerCase();
  if (/\.(jpe?g|png|webp|gif|bmp|avif)$/.test(clean)) return "image";
  if (clean.endsWith(".pdf")) return "pdf";
  return "file";
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeTransactionAttachment<
  T extends { id: string; attachmentUrl: string | null }
>(tx: T): T & { attachmentType: AttachmentKind | null } {
  if (!tx.attachmentUrl) {
    return { ...tx, attachmentType: null };
  }

  const kind = detectAttachmentKind(tx.attachmentUrl);
  if (tx.attachmentUrl.startsWith("data:")) {
    return {
      ...tx,
      attachmentUrl: `/api/transactions/${tx.id}/attachment`,
      attachmentType: kind,
    };
  }

  return {
    ...tx,
    attachmentType: kind,
  };
}
