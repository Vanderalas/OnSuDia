import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Play,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import type { LessonMeta, OptionKey, QuizConfig, QuizMode, StudyQuestion, StudyStats, SubjectId } from '../types';
import { prepareOptions, shuffleArray, type PreparedOption } from '../utils/study';

interface QuizViewProps {
  lessons: LessonMeta[];
  questions: StudyQuestion[];
  stats: StudyStats;
  initialConfig?: QuizConfig | null;
  onRecordAnswer: (questionId: string, isCorrect: boolean) => void;
  onToggleFlag: (questionId: string) => void;
  onExit: () => void;
  autoStart?: boolean;
}

interface SessionItem {
  question: StudyQuestion;
  options: PreparedOption[];
}

export function QuizView({
  lessons,
  questions,
  stats,
  initialConfig,
  onRecordAnswer,
  onToggleFlag,
  onExit,
  autoStart = false,
}: QuizViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>(
    initialConfig?.subjectFilter ?? 'all'
  );
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>(
    initialConfig?.lessonIds ?? []
  );
  const [mode, setMode] = useState<QuizMode>(initialConfig?.mode ?? 'random');
  const [count, setCount] = useState<number>(initialConfig?.count ?? 15);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(
    initialConfig?.shuffleOptions ?? true
  );

  const [session, setSession] = useState<SessionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedKey, setSelectedKey] = useState<OptionKey | null>(null);
  const [results, setResults] = useState<{ questionId: string; isCorrect: boolean; chosenText: string }[]>([]);
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');

  const availableLessons = useMemo(
    () => lessons.filter((l) => subjectFilter === 'all' || l.subject === subjectFilter),
    [lessons, subjectFilter]
  );

  const buildPool = useCallback(
    (overrideLessons?: string[], overrideMode?: QuizMode, overrideSubject?: 'all' | SubjectId) => {
      const targetSubject = overrideSubject ?? subjectFilter;
      const targetLessons = overrideLessons ?? selectedLessonIds;
      const targetMode = overrideMode ?? mode;

      let pool = questions.filter((q) => {
        if (targetLessons.length > 0) {
          return targetLessons.includes(q.lessonId);
        }
        if (q.isBonus) return false;
        return targetSubject === 'all' || q.subject === targetSubject;
      });

      if (targetMode === 'unmastered') {
        const unm = pool.filter((q) => (stats.progressById[q.id]?.box ?? 0) < 3);
        if (unm.length > 0) pool = unm;
      } else if (targetMode === 'wrong') {
        const wr = pool.filter((q) => {
          const p = stats.progressById[q.id];
          return p && (p.wrongCount > 0 || p.box === 1 || p.flagged);
        });
        pool = wr;
      }

      if (targetMode !== 'ordered') {
        pool = shuffleArray(pool);
      }

      return pool;
    },
    [mode, questions, selectedLessonIds, stats.progressById, subjectFilter]
  );

  const startSession = useCallback(
    (customQuestions?: StudyQuestion[], customShuffle?: boolean) => {
      const pool = customQuestions ?? buildPool();
      if (pool.length === 0) return;
      const limited = !customQuestions && count > 0 ? pool.slice(0, count) : pool;
      const shouldShuffleOpts = customShuffle ?? shuffleOptions;
      setSession(
        limited.map((q) => ({
          question: q,
          options: prepareOptions(q.options, shouldShuffleOpts),
        }))
      );
      setCurrentIndex(0);
      setSelectedKey(null);
      setResults([]);
      setPhase('active');
    },
    [buildPool, count, shuffleOptions]
  );

  useEffect(() => {
    if (autoStart && initialConfig) {
      const pool = buildPool(initialConfig.lessonIds, initialConfig.mode, initialConfig.subjectFilter);
      const limited = initialConfig.count > 0 ? pool.slice(0, initialConfig.count) : pool;
      if (limited.length > 0) {
        setSession(
          limited.map((q) => ({
            question: q,
            options: prepareOptions(q.options, initialConfig.shuffleOptions),
          }))
        );
        setCurrentIndex(0);
        setSelectedKey(null);
        setResults([]);
        setPhase('active');
      }
    }
    // Run only when mounted with a specific launch config
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConfig, autoStart]);

  const currentItem = session[currentIndex];
  const isAnswered = selectedKey !== null;

  const handleChoose = useCallback(
    (opt: PreparedOption) => {
      if (!currentItem || selectedKey !== null) return;
      setSelectedKey(opt.displayKey);
      const isCorrect = opt.originalKey === currentItem.question.answer;
      onRecordAnswer(currentItem.question.id, isCorrect);
      setResults((prev) => [
        ...prev,
        { questionId: currentItem.question.id, isCorrect, chosenText: opt.text },
      ]);
    },
    [currentItem, onRecordAnswer, selectedKey]
  );

  const handleNext = useCallback(() => {
    if (!currentItem) return;
    if (currentIndex + 1 >= session.length) {
      setPhase('summary');
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedKey(null);
    }
  }, [currentIndex, currentItem, session.length]);

  // Keyboard shortcuts during quiz
  useEffect(() => {
    if (phase !== 'active' || !currentItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const upper = e.key.toUpperCase();
      if (selectedKey === null) {
        const keyMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
        if (upper in keyMap) {
          const opt = currentItem.options[keyMap[upper]];
          if (opt) {
            e.preventDefault();
            handleChoose(opt);
          }
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentItem, handleChoose, handleNext, phase, selectedKey]);

  const toggleLesson = (id: string) => {
    setSelectedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const previewPool = buildPool();

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-slate-900">
              Cấu hình bài luyện tập
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Chọn phạm vi bài học và số câu. Phím tắt hỗ trợ: A–D hoặc 1–4 để chọn, Enter để sang câu tiếp.
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          {/* Subject */}
          <div className="space-y-2.5">
            <label className="text-sm font-medium text-slate-900">Môn học</label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: 'Cả Sử & Địa' },
                  { id: 'su', label: 'Chỉ Lịch sử' },
                  { id: 'dia', label: 'Chỉ Địa lí' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSubjectFilter(item.id);
                    setSelectedLessonIds([]);
                  }}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    subjectFilter === item.id
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lessons multi-select */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-900">
                Chọn bài cụ thể <span className="font-normal text-slate-500">(bỏ trống để lấy tất cả)</span>
              </label>
              {selectedLessonIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedLessonIds([])}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableLessons.map((lesson) => {
                const selected = selectedLessonIds.includes(lesson.id);
                const qCount = questions.filter((q) => q.lessonId === lesson.id).length;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => toggleLesson(lesson.id)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? 'border-blue-700 bg-blue-50 text-blue-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">
                      {lesson.subject === 'su' ? 'Sử' : 'Địa'} · {lesson.shortTitle}: {lesson.title.replace(/^Bài \d+\.\s*/, '')}
                    </span>
                    <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">{qCount}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2.5">
            <label className="text-sm font-medium text-slate-900">Chế độ chọn câu</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'random', label: 'Ngẫu nhiên' },
                  { id: 'unmastered', label: 'Chưa thuộc' },
                  { id: 'wrong', label: 'Hay sai / gắn cờ' },
                  { id: 'ordered', label: 'Theo thứ tự đề' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    mode === m.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Count & Shuffle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-900 mr-1">Số câu:</span>
              {[10, 15, 25, 0].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setCount(val)}
                  className={`rounded-md border px-3 py-1.5 text-sm font-mono tabular-nums transition-colors ${
                    count === val
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {val === 0 ? 'Tất cả' : val}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShuffleOptions((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors self-start sm:self-auto ${
                shuffleOptions
                  ? 'border-blue-700 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              {shuffleOptions ? 'Đang xáo đáp án A–D' : 'Giữ nguyên thứ tự A–D'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <p className="text-sm text-slate-600">
              {previewPool.length === 0
                ? 'Không có câu nào khớp bộ lọc (có thể bạn chưa có câu sai/gắn cờ).'
                : `Sẵn sàng ${count > 0 ? Math.min(count, previewPool.length) : previewPool.length} / ${previewPool.length} câu phù hợp.`}
            </p>
            <button
              type="button"
              disabled={previewPool.length === 0}
              onClick={() => startSession()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Bắt đầu làm bài
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const correctCount = results.filter((r) => r.isCorrect).length;
    const total = session.length;
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const wrongQuestions = session
      .filter((s) => results.find((r) => r.questionId === s.question.id && !r.isCorrect))
      .map((s) => s.question);

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-sm text-slate-500">Hoàn thành phiên luyện tập</p>
            <h1 className="font-serif text-3xl font-semibold text-slate-900 tabular-nums">
              Bạn đúng {correctCount} / {total} câu ({pct}%)
            </h1>
            <p className="text-sm text-slate-600">
              {pct >= 90
                ? 'Rất chắc tay rồi! Tiếp tục chuyển sang bài khác hoặc tăng độ khó bằng cách xáo đáp án.'
                : pct >= 70
                  ? 'Khá ổn! Làm lại những câu vừa sai để ghi nhớ dứt điểm nhé.'
                  : 'Đừng ngại làm sai — xem lại đáp án bên dưới rồi bấm “Làm lại câu sai” để nhớ nhanh.'}
            </p>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-600' : pct >= 50 ? 'bg-blue-700' : 'bg-amber-600'}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => startSession(wrongQuestions, true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Làm lại {wrongQuestions.length} câu sai
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Cấu hình đề mới
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 px-3 py-2"
            >
              Quay lại
            </button>
          </div>
        </div>

        {wrongQuestions.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              Xem lại các câu vừa sai ({wrongQuestions.length})
            </h2>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {wrongQuestions.map((q) => {
                const correctOpt = q.options.find((o) => o.key === q.answer);
                return (
                  <div key={q.id} className="p-5 space-y-2">
                    <div className="text-xs text-slate-500">
                      {q.subject === 'su' ? 'Lịch sử' : 'Địa lí'} · {q.lessonTitle} · Câu {q.number}
                    </div>
                    <p className="font-medium text-slate-900 leading-relaxed">{q.prompt}</p>
                    <p className="text-sm text-emerald-800 font-medium inline-flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Đáp án đúng: {q.answer}. {correctOpt?.text}
                      </span>
                    </p>
                    {q.note && <p className="text-xs text-slate-500">{q.note}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Active quiz phase
  if (!currentItem) return null;
  const q = currentItem.question;
  const progressPct = ((currentIndex + (isAnswered ? 1 : 0)) / session.length) * 100;
  const correctDisplayOption = currentItem.options.find((o) => o.originalKey === q.answer);
  const chosenOption = currentItem.options.find((o) => o.displayKey === selectedKey);
  const isCurrentCorrect = chosenOption?.originalKey === q.answer;
  const isFlagged = stats.progressById[q.id]?.flagged ?? false;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Top progress bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Thoát đề
        </button>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <span className="font-mono tabular-nums font-medium text-slate-900">
            Câu {currentIndex + 1}/{session.length}
          </span>
          <span className="hidden sm:inline text-slate-400">·</span>
          <span className="hidden sm:inline font-mono tabular-nums text-emerald-700">
            Đúng {results.filter((r) => r.isCorrect).length}
          </span>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-blue-700 transition-transform duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="text-xs text-slate-500">
            <span className={q.subject === 'su' ? 'font-medium text-amber-800' : 'font-medium text-teal-800'}>
              {q.subject === 'su' ? 'Lịch sử' : 'Địa lí'}
            </span>
            <span className="mx-1.5">·</span>
            <span>{q.lessonTitle}</span>
            <span className="mx-1.5">·</span>
            <span className="font-mono tabular-nums">Câu {q.number}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleFlag(q.id)}
            aria-label={isFlagged ? 'Bỏ đánh dấu cần ôn' : 'Đánh dấu cần ôn'}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFlagged
                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isFlagged ? 'fill-amber-600 text-amber-600' : ''}`} aria-hidden="true" />
            {isFlagged ? 'Đã gắn cờ' : 'Đánh dấu'}
          </button>
        </div>

        <h2 className="font-serif text-xl sm:text-2xl font-medium text-slate-900 leading-snug">
          {q.prompt}
        </h2>

        <div className="space-y-3" role="group" aria-label="Các phương án trả lời">
          {currentItem.options.map((opt) => {
            const isCorrectOpt = opt.originalKey === q.answer;
            const isSelected = selectedKey === opt.displayKey;

            let optionClasses =
              'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40';
            if (isAnswered) {
              if (isCorrectOpt) {
                optionClasses = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-medium';
              } else if (isSelected) {
                optionClasses = 'border-rose-600 bg-rose-50 text-rose-950';
              } else {
                optionClasses = 'border-slate-200 bg-slate-50/70 text-slate-400';
              }
            }

            return (
              <button
                key={opt.displayKey}
                type="button"
                disabled={isAnswered}
                onClick={() => handleChoose(opt)}
                className={`w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${optionClasses} disabled:cursor-default`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                    isAnswered && isCorrectOpt
                      ? 'bg-emerald-600 text-white'
                      : isAnswered && isSelected
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {opt.displayKey}
                </span>
                <span className="flex-1 text-sm sm:text-base leading-relaxed">{opt.text}</span>
                {isAnswered && isCorrectOpt && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                )}
                {isAnswered && isSelected && !isCorrectOpt && (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-700 mt-0.5" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback panel */}
        {isAnswered && (
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              isCurrentCorrect
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                : 'border-rose-200 bg-rose-50/80 text-rose-950'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {isCurrentCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      <span>Chính xác!</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-rose-700" aria-hidden="true" />
                      <span>
                        Chưa đúng — đáp án là {correctDisplayOption?.displayKey}. {correctDisplayOption?.text}
                      </span>
                    </>
                  )}
                </div>
                {q.note && <p className="text-xs leading-relaxed opacity-90">{q.note}</p>}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {currentIndex + 1 >= session.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
