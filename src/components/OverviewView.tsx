import { useState } from 'react';
import { BookOpen, CheckCircle2, FileText, Layers, Play, RotateCcw } from 'lucide-react';
import type { LessonMeta, StudyQuestion, StudyStats, SubjectId } from '../types';
import { getMasterySummary } from '../utils/study';

interface OverviewViewProps {
  lessons: LessonMeta[];
  questions: StudyQuestion[];
  stats: StudyStats;
  onStartQuiz: (lessonIds: string[], mode?: 'random' | 'unmastered' | 'wrong' | 'ordered', count?: number) => void;
  onStartFlashcards: (lessonIds: string[]) => void;
  onOpenPdf: () => void;
}

export function OverviewView({
  lessons,
  questions,
  stats,
  onStartQuiz,
  onStartFlashcards,
  onOpenPdf,
}: OverviewViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');

  const mainQuestions = questions.filter((q) => !q.isBonus);
  const mainSummary = getMasterySummary(mainQuestions, stats);
  const accuracy =
    stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;

  const wrongIds = mainQuestions.filter((q) => {
    const p = stats.progressById[q.id];
    return p && (p.wrongCount > 0 || p.box === 1);
  });

  const mainLessons = lessons.filter(
    (l) => !l.isBonus && (subjectFilter === 'all' || l.subject === subjectFilter)
  );

  const suCount = mainQuestions.filter((q) => q.subject === 'su').length;
  const diaCount = mainQuestions.filter((q) => q.subject === 'dia').length;

  return (
    <div className="space-y-10">
      {/* Intro section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200/90 pb-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm text-slate-500">
            Học kì 1 · Lịch sử 8–12 &amp; Địa lí 8, 10, 12, 13
          </p>
          <h1
            className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Ôn nhanh, nhớ lâu từng câu trắc nghiệm Sử và Địa.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            Tổng hợp {mainQuestions.length} câu từ bộ đề PDF ({suCount} câu Sử, {diaCount} câu Địa). Luyện bằng thẻ lật, trắc nghiệm xáo đáp án và theo dõi những câu còn hay nhầm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onStartQuiz([], wrongIds.length > 0 ? 'wrong' : 'unmastered', 15)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {wrongIds.length > 0 ? `Ôn ${wrongIds.length} câu cần xem lại` : 'Bắt đầu phiên ôn 15 câu'}
          </button>
          <button
            type="button"
            onClick={onOpenPdf}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Xem PDF gốc
          </button>
        </div>
      </section>

      {/* Progress strip */}
      <section aria-label="Thống kê học tập" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Mức độ đã thuộc</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {mainSummary.mastered}/{mainSummary.total}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              ({mainSummary.percent}%)
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-transform duration-300 origin-left"
              style={{ width: `${mainSummary.percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Câu cần ôn lại</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {mainSummary.needsReview}
            </span>
            <span className="text-xs text-slate-500">câu</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Tự động lưu khi trả lời sai hoặc đánh dấu
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Độ chính xác</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.totalAnswered > 0 ? `${accuracy}%` : '—'}
            </span>
            {stats.totalAnswered > 0 && (
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {stats.totalCorrect}/{stats.totalAnswered}
              </span>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Tính trên tất cả lượt làm trắc nghiệm
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Chuỗi đúng hiện tại</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.streak}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              · cao nhất {stats.bestStreak}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Trả lời đúng 3 lần để tính là đã thuộc
          </p>
        </div>
      </section>

      {/* Filter & Lesson Cards */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">
              Danh sách bài học
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Lưu ý: Bản quét PDF gồm Sử bài 8–12 và Địa bài 8, 10, 12, 13 (không có trang Địa bài 9 và bài 11).
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Lọc theo môn học"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 self-start sm:self-auto shrink-0"
          >
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'su', label: 'Lịch sử' },
                { id: 'dia', label: 'Địa lí' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={subjectFilter === tab.id}
                onClick={() => setSubjectFilter(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  subjectFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mainLessons.map((lesson) => {
            const lessonQs = questions.filter((q) => q.lessonId === lesson.id);
            const sum = getMasterySummary(lessonQs, stats);
            const isSu = lesson.subject === 'su';
            const isDone = sum.total > 0 && sum.mastered === sum.total;

            return (
              <article
                key={lesson.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className={isSu ? 'font-medium text-amber-800' : 'font-medium text-teal-800'}>
                      {isSu ? 'Lịch sử' : 'Địa lí'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {sum.total} câu
                    </span>
                  </div>

                  <h3 className="mt-2 font-serif text-lg font-semibold text-slate-900 leading-snug">
                    {lesson.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {lesson.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />}
                      {isDone ? 'Đã thuộc toàn bộ' : `Thuộc ${sum.mastered}/${sum.total} câu`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {sum.needsReview > 0 ? `${sum.needsReview} cần ôn` : `${sum.percent}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-transform duration-300 ${
                        isDone ? 'bg-emerald-600' : isSu ? 'bg-amber-700' : 'bg-teal-700'
                      }`}
                      style={{ width: `${sum.percent}%` }}
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onStartQuiz([lesson.id], 'ordered', 0)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Luyện bài này
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartFlashcards([lesson.id])}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      Thẻ lật
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Quick shortcut bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="space-y-1">
          <h3 className="font-medium text-slate-900">Mẹo học thuộc nhanh trước giờ kiểm tra</h3>
          <p className="text-sm text-slate-600">
            Bật chế độ “Xáo trộn thứ tự đáp án” khi làm trắc nghiệm để nhớ đúng nội dung thay vì nhớ máy móc chữ cái A, B, C, D.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onStartQuiz([], 'random', 20)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Đề ngẫu nhiên 20 câu
        </button>
      </section>
    </div>
  );
}
