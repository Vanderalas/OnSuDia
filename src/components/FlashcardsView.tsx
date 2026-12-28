import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Eye,
  EyeOff,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react';
import type { LessonMeta, StudyQuestion, StudyStats, SubjectId } from '../types';
import { getProgressLabel, shuffleArray } from '../utils/study';

interface FlashcardsViewProps {
  lessons: LessonMeta[];
  questions: StudyQuestion[];
  stats: StudyStats;
  initialLessonIds?: string[];
  onRate: (questionId: string, rating: 'again' | 'okay' | 'mastered') => void;
  onToggleFlag: (questionId: string) => void;
  onExit: () => void;
}

export function FlashcardsView({
  lessons,
  questions,
  stats,
  initialLessonIds = [],
  onRate,
  onToggleFlag,
  onExit,
}: FlashcardsViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [lessonId, setLessonId] = useState<string>(initialLessonIds[0] ?? 'all');
  const [showChoices, setShowChoices] = useState(false);
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const filteredLessons = useMemo(
    () => lessons.filter((l) => subjectFilter === 'all' || l.subject === subjectFilter),
    [lessons, subjectFilter]
  );

  const deck = useMemo(() => {
    let list = questions.filter((q) => {
      if (lessonId !== 'all') return q.lessonId === lessonId;
      if (q.isBonus) return false;
      return subjectFilter === 'all' || q.subject === subjectFilter;
    });
    if (onlyUnmastered) {
      const unm = list.filter((q) => (stats.progressById[q.id]?.box ?? 0) < 3);
      if (unm.length > 0) list = unm;
    }
    if (shuffleSeed > 0) {
      list = shuffleArray(list);
    }
    return list;
  }, [lessonId, onlyUnmastered, questions, shuffleSeed, stats.progressById, subjectFilter]);

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const current = deck[safeIndex];

  const move = useCallback(
    (delta: number) => {
      if (deck.length === 0) return;
      setIsFlipped(false);
      setIndex((prev) => (prev + delta + deck.length) % deck.length);
    },
    [deck.length]
  );

  const handleRate = useCallback(
    (rating: 'again' | 'okay' | 'mastered') => {
      if (!current) return;
      onRate(current.id, rating);
      move(1);
    },
    [current, move, onRate]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === ' ') {
        e.preventDefault();
        setIsFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        move(1);
      } else if (e.key === 'ArrowLeft') {
        move(-1);
      } else if (isFlipped && e.key === '1') {
        handleRate('again');
      } else if (isFlipped && e.key === '2') {
        handleRate('okay');
      } else if (isFlipped && e.key === '3') {
        handleRate('mastered');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRate, isFlipped, move]);

  const correctOption = current?.options.find((o) => o.key === current.answer);
  const progress = current ? stats.progressById[current.id] : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-slate-900">Thẻ ghi nhớ</h1>
          <p className="mt-1 text-sm text-slate-600">
            Bấm thẻ hoặc nhấn Space để lật. Dùng phím 1 / 2 / 3 để tự đánh giá mức độ nhớ.
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <select
          aria-label="Chọn môn"
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value as 'all' | SubjectId);
            setLessonId('all');
            setIndex(0);
            setIsFlipped(false);
          }}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
        >
          <option value="all">Cả Sử &amp; Địa</option>
          <option value="su">Lịch sử</option>
          <option value="dia">Địa lí</option>
        </select>

        <select
          aria-label="Chọn bài học"
          value={lessonId}
          onChange={(e) => {
            setLessonId(e.target.value);
            setIndex(0);
            setIsFlipped(false);
          }}
          className="max-w-xs truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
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
          onClick={() => setShowChoices((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            showChoices
              ? 'border-blue-700 bg-blue-50 text-blue-800'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {showChoices ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showChoices ? 'Đang hiện gợi ý A–D' : 'Tự nhớ không gợi ý'}
        </button>

        <button
          type="button"
          onClick={() => {
            setOnlyUnmastered((v) => !v);
            setIndex(0);
            setIsFlipped(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
            onlyUnmastered
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          Chỉ câu chưa thuộc
        </button>

        <button
          type="button"
          onClick={() => {
            setShuffleSeed((s) => s + 1);
            setIndex(0);
            setIsFlipped(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap ml-auto"
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          Trộn thẻ
        </button>
      </div>

      {current ? (
        <div className="space-y-5">
          {/* Card counter */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono tabular-nums text-sm text-slate-800 font-medium">
              Thẻ {safeIndex + 1} / {deck.length}
            </span>
            <div className="flex items-center gap-3">
              <span>Trạng thái: {getProgressLabel(progress?.box ?? 0)}</span>
              <button
                type="button"
                onClick={() => onToggleFlag(current.id)}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-amber-700"
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${progress?.flagged ? 'fill-amber-600 text-amber-600' : ''}`}
                  aria-hidden="true"
                />
                {progress?.flagged ? 'Đã gắn cờ' : 'Gắn cờ'}
              </button>
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-card">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsFlipped((v) => !v);
                }
              }}
              aria-label={isFlipped ? 'Lật lại xem câu hỏi' : 'Lật thẻ xem đáp án'}
              className={`card-inner relative grid min-h-[340px] w-full cursor-pointer select-none ${
                isFlipped ? 'is-flipped' : ''
              }`}
            >
              {/* Front */}
              <div className="card-face col-start-1 row-start-1 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    <span className={current.subject === 'su' ? 'font-medium text-amber-800' : 'font-medium text-teal-800'}>
                      {current.subject === 'su' ? 'Lịch sử' : 'Địa lí'}
                    </span>
                    <span className="mx-1.5">·</span>
                    <span>{current.lessonTitle}</span>
                    <span className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">Câu {current.number}</span>
                  </span>
                  <span className="text-slate-400">Mặt trước</span>
                </div>

                <div className="my-8 space-y-5">
                  <p className="font-serif text-xl sm:text-2xl font-medium text-slate-900 leading-snug">
                    {current.prompt}
                  </p>

                  {showChoices && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600 pt-2">
                      {current.options.map((opt) => (
                        <li
                          key={opt.key}
                          className="rounded-lg bg-slate-50 px-3 py-2 border border-slate-100"
                        >
                          <span className="font-mono font-semibold text-slate-700 mr-1.5">{opt.key}.</span>
                          {opt.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 text-xs font-medium text-blue-700">
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Chạm hoặc nhấn Space để xem đáp án
                </div>
              </div>

              {/* Back */}
              <div className="card-face card-face-back col-start-1 row-start-1 flex flex-col justify-between rounded-2xl border border-blue-200 bg-blue-50/40 p-7 sm:p-10 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Đáp án đúng</span>
                  <span className="font-mono tabular-nums">Câu {current.number}</span>
                </div>

                <div className="my-8 space-y-4">
                  <p className="text-sm text-slate-600 leading-relaxed">{current.prompt}</p>
                  <div className="rounded-xl border border-emerald-200 bg-white p-5">
                    <p className="font-serif text-xl sm:text-2xl font-semibold text-emerald-900 leading-snug">
                      {current.answer}. {correctOption?.text}
                    </p>
                  </div>
                  {current.note && (
                    <p className="text-xs text-slate-600 leading-relaxed">Ghi chú: {current.note}</p>
                  )}
                </div>

                <div className="text-center text-xs text-slate-500">
                  Chọn mức độ nhớ bên dưới để chuyển thẻ tiếp theo
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          {isFlipped ? (
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleRate('again')}
                className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-rose-900 transition-colors hover:bg-rose-100"
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <X className="h-4 w-4" aria-hidden="true" />
                  Chưa nhớ
                </span>
                <span className="font-mono text-xs text-rose-700">Phím 1</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('okay')}
                className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-900 transition-colors hover:bg-amber-100"
              >
                <span className="text-sm font-semibold">Nhớ mang máng</span>
                <span className="font-mono text-xs text-amber-700">Phím 2</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('mastered')}
                className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-emerald-900 transition-colors hover:bg-emerald-100"
              >
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Đã thuộc
                </span>
                <span className="font-mono text-xs text-emerald-700">Phím 3</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => move(-1)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Thẻ trước
              </button>
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
              >
                Lật xem đáp án
              </button>
              <button
                type="button"
                onClick={() => move(1)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Thẻ tiếp
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-600">
          Không tìm thấy thẻ nào trong bộ lọc hiện tại.
        </div>
      )}
    </div>
  );
}
