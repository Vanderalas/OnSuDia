/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { FlashcardsView } from './components/FlashcardsView';
import { OverviewView } from './components/OverviewView';
import { PdfViewerModal } from './components/PdfViewerModal';
import { QuestionBankView } from './components/QuestionBankView';
import { QuizView } from './components/QuizView';
import { VaultModal } from './components/VaultModal';
import { VaultView } from './components/VaultView';
import { PDF_LESSONS, PDF_QUESTIONS } from './data/pdfQuestions';
import { VAULT_QUESTIONS } from './data/vaultData';
import type { AppView, LessonMeta, QuizConfig, StudyStats, SubjectId } from './types';
import {
  clearStudyStats,
  DEFAULT_STATS,
  loadStudyStats,
  recordFlashcardRating,
  recordQuizResult,
  saveStudyStats,
  toggleQuestionFlag,
} from './utils/storage';

const VAULT_LESSONS: LessonMeta[] = [
  {
    id: 'vault-su',
    subject: 'su',
    number: 1,
    title: 'Trọng tâm Lịch sử (14 câu)',
    shortTitle: 'Sử',
    description: '14 câu trọng tâm trên 2 tờ đầu.',
  },
  {
    id: 'vault-dia',
    subject: 'dia',
    number: 2,
    title: 'Trọng tâm Địa lí (21 câu)',
    shortTitle: 'Địa',
    description: '21 câu trọng tâm trên tờ 2 và tờ 3.',
  },
];

const NAV_ITEMS: { id: Exclude<AppView, 'vault'>; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'quiz', label: 'Luyện tập' },
  { id: 'flashcards', label: 'Thẻ nhớ' },
  { id: 'bank', label: 'Ngân hàng câu' },
];

export default function App() {
  const [view, setView] = useState<AppView>('overview');
  const [stats, setStats] = useState<StudyStats>(() => loadStudyStats());
  const [quizConfig, setQuizConfig] = useState<QuizConfig | null>(null);
  const [quizAutoStart, setQuizAutoStart] = useState(false);
  const [flashcardLessonIds, setFlashcardLessonIds] = useState<string[]>([]);
  const [pdfOpen, setPdfOpen] = useState(false);

  // Discreet vault state (resets on reload)
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);

  useEffect(() => {
    saveStudyStats(stats);
  }, [stats]);

  const handleRecordAnswer = useCallback((questionId: string, isCorrect: boolean) => {
    setStats((prev) => recordQuizResult(prev, questionId, isCorrect));
  }, []);

  const handleFlashcardRate = useCallback(
    (questionId: string, rating: 'again' | 'okay' | 'mastered') => {
      setStats((prev) => recordFlashcardRating(prev, questionId, rating));
    },
    []
  );

  const handleToggleFlag = useCallback((questionId: string) => {
    setStats((prev) => toggleQuestionFlag(prev, questionId));
  }, []);

  const handleResetProgress = useCallback(() => {
    clearStudyStats();
    setStats(DEFAULT_STATS);
  }, []);

  const handleStartQuiz = useCallback(
    (
      lessonIds: string[],
      mode: 'random' | 'unmastered' | 'wrong' | 'ordered' = 'random',
      count = 15
    ) => {
      setQuizConfig({
        source: 'pdf',
        subjectFilter: 'all',
        lessonIds,
        mode,
        count,
        shuffleOptions: mode !== 'ordered',
      });
      setQuizAutoStart(true);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleStartVaultQuiz = useCallback((subject: 'all' | SubjectId) => {
    setQuizConfig({
      source: 'vault',
      subjectFilter: subject,
      lessonIds: [],
      mode: 'random',
      count: 0,
      shuffleOptions: true,
    });
    setQuizAutoStart(true);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartFlashcards = useCallback((lessonIds: string[]) => {
    setFlashcardLessonIds(lessonIds);
    setView('flashcards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = (nextView: Exclude<AppView, 'vault'>) => {
    if (nextView === 'quiz') {
      setQuizConfig(null);
      setQuizAutoStart(false);
    }
    if (nextView === 'flashcards') {
      setFlashcardLessonIds([]);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeQuizIsVault = quizConfig?.source === 'vault' && vaultUnlocked;

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f9] text-[#18212f]">
      {/* Top Bar — 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-[#f6f7f9]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
          {/* Zone 1: Single text brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="font-serif text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Sử Địa 9
          </button>

          {/* Zone 2: 4 single-line nav links */}
          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => handleStartQuiz([], 'unmastered', 10)}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            Ôn nhanh
          </button>
        </div>

        {/* Compact mobile tabs */}
        <nav
          aria-label="Điều hướng di động"
          className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-200/70 px-3 py-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 sm:py-10">
        {view === 'overview' && (
          <OverviewView
            lessons={PDF_LESSONS}
            questions={PDF_QUESTIONS}
            stats={stats}
            onStartQuiz={handleStartQuiz}
            onStartFlashcards={handleStartFlashcards}
            onOpenPdf={() => setPdfOpen(true)}
          />
        )}

        {view === 'quiz' && (
          <QuizView
            lessons={activeQuizIsVault ? VAULT_LESSONS : PDF_LESSONS}
            questions={activeQuizIsVault ? VAULT_QUESTIONS : PDF_QUESTIONS}
            stats={stats}
            initialConfig={quizConfig}
            autoStart={quizAutoStart}
            onRecordAnswer={handleRecordAnswer}
            onToggleFlag={handleToggleFlag}
            onExit={() => {
              if (activeQuizIsVault) {
                setView('vault');
              } else {
                navigate('overview');
              }
            }}
          />
        )}

        {view === 'flashcards' && (
          <FlashcardsView
            lessons={PDF_LESSONS}
            questions={PDF_QUESTIONS}
            stats={stats}
            initialLessonIds={flashcardLessonIds}
            onRate={handleFlashcardRate}
            onToggleFlag={handleToggleFlag}
            onExit={() => navigate('overview')}
          />
        )}

        {view === 'bank' && (
          <QuestionBankView
            lessons={PDF_LESSONS}
            questions={PDF_QUESTIONS}
            stats={stats}
            onToggleFlag={handleToggleFlag}
            onResetProgress={handleResetProgress}
          />
        )}

        {view === 'vault' && vaultUnlocked && (
          <VaultView
            onLock={() => {
              setVaultUnlocked(false);
              setView('overview');
            }}
            onStartVaultQuiz={handleStartVaultQuiz}
          />
        )}
      </main>

      {/* Quiet Footer with tiny discreet trigger dot */}
      <footer className="mt-12 border-t border-slate-200/80 py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 text-xs text-slate-400">
          <span>Ôn tập học kì 1 · Lớp 9</span>
          <div className="flex items-center gap-2">
            <span>Tiến độ lưu trên trình duyệt này</span>
            <button
              type="button"
              onClick={() => {
                if (vaultUnlocked) {
                  setView('vault');
                } else {
                  setVaultModalOpen(true);
                }
              }}
              aria-label="."
              title=""
              className="inline-flex h-4 w-4 items-center justify-center rounded-full opacity-35 hover:opacity-75 transition-opacity focus-visible:opacity-100"
            >
              <span className="h-[5px] w-[5px] rounded-full bg-slate-400" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>

      <PdfViewerModal open={pdfOpen} onClose={() => setPdfOpen(false)} />

      <VaultModal
        open={vaultModalOpen}
        onClose={() => setVaultModalOpen(false)}
        onUnlock={() => {
          setVaultModalOpen(false);
          setVaultUnlocked(true);
          setView('vault');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
