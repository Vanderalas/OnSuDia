import { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, Eye, EyeOff, RotateCcw, Search } from 'lucide-react';
import type { LessonMeta, StudyQuestion, StudyStats, SubjectId } from '../types';
import { getProgressLabel, normalizeVietnamese } from '../utils/study';

interface QuestionBankViewProps {
  lessons: LessonMeta[];
  questions: StudyQuestion[];
  stats: StudyStats;
  onToggleFlag: (questionId: string) => void;
  onResetProgress: () => void;
}

export function QuestionBankView({
  lessons,
  questions,
  stats,
  onToggleFlag,
  onResetProgress,
}: QuestionBankViewProps) {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [lessonId, setLessonId] = useState<string>('all');
  const [onlyFlaggedOrWrong, setOnlyFlaggedOrWrong] = useState(false);
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLessons = useMemo(
    () => lessons.filter((l) => subjectFilter === 'all' || l.subject === subjectFilter),
    [lessons, subjectFilter]
  );

  const filteredQuestions = useMemo(() => {
    const qNorm = normalizeVietnamese(search);
    return questions.filter((q) => {
      if (lessonId !== 'all' && q.lessonId !== lessonId) return false;
      if (lessonId === 'all' && subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      if (onlyFlaggedOrWrong) {
        const p = stats.progressById[q.id];
        if (!p || (!p.flagged && p.wrongCount === 0 && p.box !== 1)) return false;
      }
      if (!qNorm) return true;
      const haystack = normalizeVietnamese(
        `${q.prompt} ${q.options.map((o) => o.text).join(' ')} ${q.lessonTitle}`
      );
      return haystack.includes(qNorm);
    });
  }, [lessonId, onlyFlaggedOrWrong, questions, search, stats.progressById, subjectFilter]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-slate-900">
            Ngân hàng câu hỏi &amp; đáp án
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tra cứu nhanh toàn bộ {questions.length} câu hỏi trong file PDF. Bật “Ẩn đáp án” để tự dò từng câu bằng cách bấm vào câu đó.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Đặt lại tiến độ
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs">
              <span className="text-rose-900 font-medium">Xóa toàn bộ tiến độ?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded bg-rose-700 px-2.5 py-1 font-medium text-white hover:bg-rose-800"
              >
                Xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-700 hover:text-slate-900 px-1.5 py-1"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm từ khóa (VD: Tân Trào, Truman, Sơn La, phù sa...)"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc môn"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as 'all' | SubjectId);
              setLessonId('all');
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
          >
            <option value="all">Cả Sử &amp; Địa</option>
            <option value="su">Lịch sử</option>
            <option value="dia">Địa lí</option>
          </select>

          <select
            aria-label="Lọc bài học"
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="max-w-[240px] truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
          >
            <option value="all">Tất cả bài</option>
            {filteredLessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.subject === 'su' ? 'Sử' : 'Địa'} — {l.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFlaggedOrWrong((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              onlyFlaggedOrWrong
                ? 'border-amber-600 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Hay sai / gắn cờ
          </button>

          <button
            type="button"
            onClick={() => {
              setHideAnswers((v) => !v);
              setRevealedIds({});
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              hideAnswers
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {hideAnswers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {hideAnswers ? 'Hiện lại tất cả đáp án' : 'Ẩn đáp án để tự dò'}
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 font-mono tabular-nums">
        Hiển thị {filteredQuestions.length} / {questions.length} câu
      </p>

      {/* Questions list */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-600">
          Không tìm thấy câu hỏi nào khớp từ khóa hoặc bộ lọc.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredQuestions.map((q) => {
            const p = stats.progressById[q.id];
            const isRevealed = !hideAnswers || !!revealedIds[q.id];
            const correctOpt = q.options.find((o) => o.key === q.answer);

            return (
              <article key={q.id} className="p-5 sm:p-6 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="text-xs text-slate-500">
                    <span className={q.subject === 'su' ? 'font-medium text-amber-800' : 'font-medium text-teal-800'}>
                      {q.subject === 'su' ? 'Lịch sử' : 'Địa lí'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{q.lessonTitle}</span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">Câu {q.number}</span>
                    {p && p.box > 0 && (
                      <>
                        <span className="mx-1.5">·</span>
                        <span className={p.box >= 3 ? 'text-emerald-700 font-medium' : 'text-slate-600'}>
                          {getProgressLabel(p.box)}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFlag(q.id)}
                    aria-label={p?.flagged ? 'Bỏ đánh dấu' : 'Đánh dấu cần ôn'}
                    className="text-slate-400 hover:text-amber-700 transition-colors p-1 shrink-0"
                  >
                    <Bookmark
                      className={`h-4 w-4 ${p?.flagged ? 'fill-amber-600 text-amber-600' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <p className="font-medium text-slate-900 leading-relaxed">{q.prompt}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
                  {q.options.map((opt) => {
                    const isAns = opt.key === q.answer;
                    return (
                      <div
                        key={opt.key}
                        className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 ${
                          isRevealed && isAns
                            ? 'bg-emerald-50 text-emerald-950 font-medium'
                            : 'text-slate-600'
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">
                          {opt.key}.
                        </span>
                        <span className="flex-1 leading-snug">{opt.text}</span>
                        {isRevealed && isAns && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {hideAnswers && !isRevealed && (
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    className="text-xs font-medium text-blue-700 hover:underline pt-1"
                  >
                    Hiện đáp án: Câu {q.number}
                  </button>
                )}

                {isRevealed && (q.note || hideAnswers) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                    <span>
                      {q.note
                        ? `Ghi chú: ${q.note}`
                        : `Đáp án đúng: ${q.answer}. ${correctOpt?.text}`}
                    </span>
                    {hideAnswers && (
                      <button
                        type="button"
                        onClick={() => toggleReveal(q.id)}
                        className="text-slate-500 hover:text-slate-800 underline"
                      >
                        Ẩn lại
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
