import type { OptionKey, QuestionOption, StudyQuestion, StudyStats } from '../types';

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface PreparedOption {
  displayKey: OptionKey;
  originalKey: OptionKey;
  text: string;
}

const KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function prepareOptions(options: QuestionOption[], shouldShuffle: boolean): PreparedOption[] {
  const list = shouldShuffle ? shuffleArray(options) : options;
  return list.map((opt, idx) => ({
    displayKey: KEYS[idx],
    originalKey: opt.key,
    text: opt.text,
  }));
}

export function getProgressLabel(box: 0 | 1 | 2 | 3): string {
  switch (box) {
    case 3:
      return 'Đã thuộc';
    case 2:
      return 'Khá vững';
    case 1:
      return 'Cần ôn';
    default:
      return 'Chưa học';
  }
}

export function getMasterySummary(questions: StudyQuestion[], stats: StudyStats) {
  let mastered = 0;
  let learning = 0;
  let needsReview = 0;

  for (const q of questions) {
    const p = stats.progressById[q.id];
    if (!p) continue;
    if (p.box >= 3) {
      mastered += 1;
    } else if (p.box === 2) {
      learning += 1;
    } else if (p.wrongCount > 0 || p.box === 1) {
      needsReview += 1;
    }
  }

  const total = questions.length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return {
    total,
    mastered,
    learning,
    needsReview,
    percent,
  };
}

export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}
