import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Play,
  RotateCcw,
  X,
  ZoomIn,
} from 'lucide-react';
import { ESSAY_POINTS, ESSAY_TITLE, VAULT_PHOTOS, VAULT_QUESTIONS } from '../data/vaultData';
import type { SubjectId } from '../types';

interface VaultViewProps {
  onLock: () => void;
  onStartVaultQuiz: (subject: 'all' | SubjectId) => void;
}

type VaultTab = 'mc' | 'essay' | 'photos';

export function VaultView({ onLock, onStartVaultQuiz }: VaultViewProps) {
  const [tab, setTab] = useState<VaultTab>('mc');
  const [subject, setSubject] = useState<'all' | SubjectId>('all');
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedMc, setRevealedMc] = useState<Record<string, boolean>>({});

  // Essay blank mode
  const [blankMode, setBlankMode] = useState(true);
  const [revealedBlanks, setRevealedBlanks] = useState<Record<string, boolean>>({});

  // Photo lightbox
  const [zoomSrc, setZoomSrc] = useState<{ src: string; title: string } | null>(null);

  const visibleMc = VAULT_QUESTIONS.filter((q) => subject === 'all' || q.subject === subject);

  const allBlankIds = ESSAY_POINTS.flatMap((p) =>
    p.segments.filter((s) => s.blank && s.id).map((s) => s.id as string)
  );
  const revealedCount = allBlankIds.filter((id) => revealedBlanks[id]).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-800">
            Nội dung ẩn · Trọng tâm ôn tập Sử - Địa 9
          </p>
          <h1 className="font-serif text-3xl font-semibold text-slate-900">
            Tài liệu “tà đạo” (3 tờ trọng tâm)
          </h1>
          <p className="text-sm text-slate-600">
            Gồm 35 câu trắc nghiệm (14 câu Sử, 21 câu Địa), 1 câu tự luận Pháp – Nhật (1940–1945) và 3 ảnh chụp tờ giấy gốc.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onStartVaultQuiz('all')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Thi thử 35 câu này
          </button>
          <button
            type="button"
            onClick={onLock}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Khóa lại
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Phân mục tài liệu"
        className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1"
      >
        {(
          [
            { id: 'mc', label: 'Trắc nghiệm (35)' },
            { id: 'essay', label: 'Tự luận điền khuyết' },
            { id: 'photos', label: 'Ảnh 3 tờ gốc' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Multiple choice */}
      {tab === 'mc' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Tất cả (35)' },
                  { id: 'su', label: 'Lịch sử (14)' },
                  { id: 'dia', label: 'Địa lí (21)' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubject(s.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    subject === s.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setHideAnswers((v) => !v);
                setRevealedMc({});
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {hideAnswers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hideAnswers ? 'Hiện hết đáp án' : 'Ẩn đáp án để tự dò'}
            </button>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {visibleMc.map((q) => {
              const isShown = !hideAnswers || !!revealedMc[q.id];
              return (
                <article key={q.id} className="p-5 space-y-3">
                  <div className="text-xs text-slate-500">
                    <span className={q.subject === 'su' ? 'font-medium text-amber-800' : 'font-medium text-teal-800'}>
                      {q.subject === 'su' ? 'Phần Lịch sử' : 'Phần Địa lí'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">Câu {q.number}</span>
                  </div>

                  <p className="font-medium text-slate-900 leading-relaxed">{q.prompt}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
                    {q.options.map((opt) => {
                      const isAns = opt.key === q.answer;
                      return (
                        <div
                          key={opt.key}
                          className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 ${
                            isShown && isAns
                              ? 'bg-emerald-50 text-emerald-950 font-medium'
                              : 'text-slate-600'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">
                            {opt.key}.
                          </span>
                          <span className="flex-1">{opt.text}</span>
                          {isShown && isAns && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {hideAnswers && !isShown && (
                    <button
                      type="button"
                      onClick={() => setRevealedMc((prev) => ({ ...prev, [q.id]: true }))}
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Hiện đáp án câu {q.number}
                    </button>
                  )}

                  {isShown && q.note && (
                    <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200/80 rounded-lg px-3 py-2">
                      {q.note}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Essay memorization */}
      {tab === 'essay' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              {ESSAY_TITLE}
            </h2>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setBlankMode((v) => !v);
                  setRevealedBlanks({});
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  blankMode
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {blankMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {blankMode ? 'Đang che từ khóa' : 'Hiện toàn bộ bài'}
              </button>
              {blankMode && (
                <button
                  type="button"
                  onClick={() => {
                    if (revealedCount === allBlankIds.length) {
                      setRevealedBlanks({});
                    } else {
                      const next: Record<string, boolean> = {};
                      for (const id of allBlankIds) next[id] = true;
                      setRevealedBlanks(next);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {revealedCount === allBlankIds.length ? 'Che lại tất cả' : 'Mở hết từ khóa'}
                </button>
              )}
            </div>
          </div>

          {blankMode && (
            <p className="text-xs text-slate-500">
              Chạm vào từng ô che mờ để tự kiểm tra trí nhớ ({revealedCount}/{allBlankIds.length} từ khóa đã mở).
            </p>
          )}

          <div className="space-y-5">
            {ESSAY_POINTS.map((point) => (
              <div key={point.heading} className="space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">{point.heading}</h3>
                <p className="text-base leading-8 text-slate-700">
                  {point.segments.map((seg, idx) => {
                    if (!seg.blank || !seg.id) {
                      return <span key={idx}>{seg.text}</span>;
                    }
                    const id = seg.id;
                    const shown = !blankMode || !!revealedBlanks[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          if (!blankMode) return;
                          setRevealedBlanks((prev) => ({ ...prev, [id]: !prev[id] }));
                        }}
                        className={`mx-0.5 inline rounded-md px-1.5 py-0.5 text-left font-medium transition-colors ${
                          shown
                            ? 'bg-emerald-50 text-emerald-950 underline decoration-emerald-300 underline-offset-4'
                            : 'bg-slate-200 text-transparent hover:bg-slate-300 select-none'
                        }`}
                        title={shown ? 'Từ khóa' : 'Nhấn để hiện từ khóa'}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Original Photos */}
      {tab === 'photos' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VAULT_PHOTOS.map((photo) => (
            <figure
              key={photo.id}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => setZoomSrc({ src: photo.src, title: photo.title })}
                className="relative block aspect-[3/4] w-full overflow-hidden bg-slate-100"
              >
                <img
                  src={photo.src}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white">
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Phóng to
                </span>
              </button>
              <figcaption className="p-4 space-y-0.5">
                <div className="text-sm font-medium text-slate-900">{photo.title}</div>
                <div className="text-xs text-slate-500">{photo.subtitle}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Lightbox for photos */}
      {zoomSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomSrc.title}
          onClick={() => setZoomSrc(null)}
        >
          <div
            className="relative flex max-h-[92vh] max-w-4xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between gap-4 text-white">
              <span className="text-sm font-medium">{zoomSrc.title}</span>
              <button
                type="button"
                onClick={() => setZoomSrc(null)}
                aria-label="Đóng ảnh"
                className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={zoomSrc.src}
              alt={zoomSrc.title}
              referrerPolicy="no-referrer"
              className="max-h-[84vh] w-auto rounded-lg object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
