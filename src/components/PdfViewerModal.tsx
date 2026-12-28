import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { PDF_FILE_URL } from '../data/pdfQuestions';

interface PdfViewerModalProps {
  open: boolean;
  onClose: () => void;
}

export function PdfViewerModal({ open, onClose }: PdfViewerModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tài liệu PDF gốc"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-serif text-lg font-semibold text-slate-900">Bản quét PDF gốc (8 trang)</h2>
            <p className="text-xs text-slate-500">Sử bài 8–12 &amp; Địa bài 8, 10, 12, 13</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={PDF_FILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Mở tab mới
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ PDF"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100">
          <iframe
            src={PDF_FILE_URL}
            title="Bộ đề ôn tập Sử Địa 9 PDF"
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
