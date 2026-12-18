"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  ExternalLink,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from "lucide-react";
import { AttachmentKind, detectAttachmentKind, parseDataUrl } from "@/lib/attachment";

interface AttachmentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  url: string | null;
  title?: string;
  fileName?: string;
  mimeType?: string | null;
  kind?: AttachmentKind | null;
}

export function AttachmentPreviewModal({
  open,
  onClose,
  url,
  title = "Preview Bukti Transaksi",
  fileName,
  mimeType,
  kind,
}: AttachmentPreviewModalProps) {
  const [zoomed, setZoomed] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const resolvedKind = useMemo<AttachmentKind>(() => {
    if (kind) return kind;
    return detectAttachmentKind(url, mimeType);
  }, [kind, url, mimeType]);

  // Convert data: URL to blob: URL so PDF iframe & "Open in New Tab" work cleanly across browsers
  useEffect(() => {
    setZoomed(false);
    setImgError(false);

    if (!open || !url) {
      setBlobUrl(null);
      return;
    }

    const parsed = parseDataUrl(url);
    if (!parsed) {
      setBlobUrl(null);
      return;
    }

    try {
      const binary = atob(parsed.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: parsed.mimeType });
      const createdUrl = URL.createObjectURL(blob);
      setBlobUrl(createdUrl);
      return () => {
        URL.revokeObjectURL(createdUrl);
      };
    } catch {
      setBlobUrl(null);
    }
  }, [open, url]);

  // Close only this preview modal on Escape (do not close underlying form modal)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  if (!open || !url) return null;

  const displayUrl = blobUrl || url;
  const downloadUrl =
    !blobUrl && url.startsWith("/api/transactions/")
      ? `${url}?download=1`
      : displayUrl;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-[#0f172a] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-900/80">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate">
              {title}
            </h3>
            {fileName && (
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{fileName}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {resolvedKind === "image" && !imgError && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition"
                title={zoomed ? "Perkecil" : "Perbesar"}
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Normal</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Zoom</span>
                  </>
                )}
              </button>
            )}
            <a
              href={displayUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition"
              title="Buka di Tab Baru"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tab Baru</span>
            </a>
            <a
              href={downloadUrl}
              download={fileName || "bukti-transaksi"}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5 transition"
              title="Unduh File"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition ml-1"
              aria-label="Tutup Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto bg-slate-950/90 flex items-center justify-center p-3 sm:p-5 min-h-[300px]">
          {resolvedKind === "image" && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayUrl}
              alt={fileName || title}
              onClick={() => setZoomed((z) => !z)}
              onError={() => setImgError(true)}
              className={`rounded-xl border border-slate-800 bg-slate-900 transition-all cursor-zoom-in ${
                zoomed
                  ? "max-w-none w-auto max-h-none cursor-zoom-out"
                  : "max-w-full max-h-[72vh] object-contain"
              }`}
            />
          ) : resolvedKind === "pdf" ? (
            <div className="w-full h-[72vh] flex flex-col gap-2">
              <iframe
                src={displayUrl}
                title={fileName || "Preview PDF"}
                className="w-full flex-1 rounded-xl border border-slate-800 bg-white"
              />
              <p className="text-[11px] text-slate-400 text-center">
                Jika PDF tidak tampil di browser HP, klik tombol <strong>Tab Baru</strong> atau{" "}
                <strong>Unduh</strong> di atas.
              </p>
            </div>
          ) : (
            <div className="text-center space-y-3 py-8 px-4 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto">
                {imgError ? (
                  <AlertCircle className="w-6 h-6 text-amber-400" />
                ) : (
                  <FileText className="w-6 h-6 text-sky-400" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">
                  {imgError
                    ? "Preview gambar gagal dimuat"
                    : "Preview langsung tidak tersedia untuk format ini"}
                </p>
                <p className="text-xs text-slate-400">
                  {imgError
                    ? "File mungkin sudah tidak tersedia di penyimpanan lokal lama atau format rusak."
                    : "Silakan buka di tab baru atau unduh file untuk mengecek isinya."}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Tab Baru
                </a>
                <a
                  href={downloadUrl}
                  download={fileName || "bukti-transaksi"}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh File
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
