import type { QuestionProgress, StudyStats } from '../types';

const STORAGE_KEY = 'sudia9_study_progress_v1';

export const DEFAULT_STATS: StudyStats = {
  streak: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  lastStudyDate: '',
  progressById: {},
};

export function createEmptyProgress(): QuestionProgress {
  return {
    box: 0,
    correctCount: 0,
    wrongCount: 0,
    lastReviewedAt: 0,
    flagged: false,
  };
}

export function loadStudyStats(): StudyStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<StudyStats>;
    return {
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : '',
      progressById: parsed.progressById && typeof parsed.progressById === 'object' ? parsed.progressById : {},
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStudyStats(stats: StudyStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearStudyStats(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function recordQuizResult(prev: StudyStats, questionId: string, isCorrect: boolean): StudyStats {
  const existing = prev.progressById[questionId] ?? createEmptyProgress();
  const nextBox: 0 | 1 | 2 | 3 = isCorrect
    ? (Math.min(3, existing.box + 1) as 0 | 1 | 2 | 3)
    : 1;
  const nextStreak = isCorrect ? prev.streak + 1 : 0;

  return {
    streak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalAnswered: prev.totalAnswered + 1,
    totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
    lastStudyDate: new Date().toISOString().slice(0, 10),
    progressById: {
      ...prev.progressById,
      [questionId]: {
        ...existing,
        box: isCorrect ? nextBox : existing.wrongCount > 0 || existing.box > 0 ? 1 : 0,
        correctCount: existing.correctCount + (isCorrect ? 1 : 0),
        wrongCount: existing.wrongCount + (isCorrect ? 0 : 1),
        lastReviewedAt: Date.now(),
      },
    },
  };
}

export function recordFlashcardRating(
  prev: StudyStats,
  questionId: string,
  rating: 'again' | 'okay' | 'mastered'
): StudyStats {
  const existing = prev.progressById[questionId] ?? createEmptyProgress();
  const nextBox: 0 | 1 | 2 | 3 = rating === 'mastered' ? 3 : rating === 'okay' ? 2 : 0;
  return {
    ...prev,
    lastStudyDate: new Date().toISOString().slice(0, 10),
    progressById: {
      ...prev.progressById,
      [questionId]: {
        ...existing,
        box: nextBox,
        correctCount: existing.correctCount + (rating === 'mastered' ? 1 : 0),
        wrongCount: existing.wrongCount + (rating === 'again' ? 1 : 0),
        lastReviewedAt: Date.now(),
      },
    },
  };
}

export function toggleQuestionFlag(prev: StudyStats, questionId: string): StudyStats {
  const existing = prev.progressById[questionId] ?? createEmptyProgress();
  return {
    ...prev,
    progressById: {
      ...prev.progressById,
      [questionId]: {
        ...existing,
        flagged: !existing.flagged,
      },
    },
  };
}
