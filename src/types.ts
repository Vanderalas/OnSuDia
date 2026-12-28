export type SubjectId = 'su' | 'dia';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface StudyQuestion {
  id: string;
  subject: SubjectId;
  lessonId: string;
  lessonNumber: number;
  lessonTitle: string;
  number: number;
  prompt: string;
  options: QuestionOption[];
  answer: OptionKey;
  note?: string;
  isBonus?: boolean;
  page?: number;
}

export interface LessonMeta {
  id: string;
  subject: SubjectId;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  isBonus?: boolean;
}

export interface QuestionProgress {
  /** 0 = chưa học, 1 = mới nhớ, 2 = khá vững, 3 = đã thuộc */
  box: 0 | 1 | 2 | 3;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt: number;
  flagged: boolean;
}

export interface StudyStats {
  streak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  lastStudyDate: string;
  progressById: Record<string, QuestionProgress>;
}

export type AppView = 'overview' | 'quiz' | 'flashcards' | 'bank' | 'vault';

export type QuizMode = 'random' | 'unmastered' | 'wrong' | 'ordered';

export interface QuizConfig {
  source: 'pdf' | 'vault';
  subjectFilter: 'all' | SubjectId;
  lessonIds: string[];
  mode: QuizMode;
  count: number; // 0 means all
  shuffleOptions: boolean;
}

export interface EssaySegment {
  text: string;
  blank?: boolean;
  id?: string;
}

export interface EssayPoint {
  heading: string;
  segments: EssaySegment[];
}
