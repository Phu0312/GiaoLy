export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type DifficultyLevel = 'Dễ' | 'Trung bình' | 'Khó';

export type AgeGroup = '7–8 tuổi (Khai tâm)' | '8–9 tuổi (Rước lễ)' | '9–10 tuổi (Thêm sức)' | '7–10 tuổi (Chung)';

export type AppThemeId = 'little-angel' | 'garden-of-eden' | 'rainbow-love' | 'star-of-faith';

export interface AppThemeConfig {
  id: AppThemeId;
  name: string;
  description: string;
  bgGradient: string;
  headerBg: string;
  cardBorder: string;
  accentColor: string;
  badgeBg: string;
  icon: string;
}

export const DEFAULT_CATEGORIES = [
  'Thiên Chúa tạo dựng',
  'Chúa Giêsu',
  'Đức Mẹ Maria',
  'Các Thánh',
  'Kinh Thánh',
  'Mười Điều Răn',
  'Bảy Bí Tích',
  'Thánh lễ',
  'Các mùa phụng vụ',
  'Đời sống cầu nguyện',
  'Kiến thức giáo lý tổng hợp',
] as const;

export interface QuestionOption {
  key: OptionKey;
  text: string;
  /** Original key before shuffling (used internally during game session) */
  originalKey?: OptionKey;
}

export interface Question {
  id: string;
  quizId: string;
  orderIndex: number;
  content: string;
  imageUrl?: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: OptionKey;
  explanation?: string;
  bibleVerse?: string;
  difficulty: DifficultyLevel;
  points: number;
  createdAt: string;
  updatedAt: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  coverImage?: string;
  recommendedAge: AgeGroup;
  difficulty: DifficultyLevel;
  questionCount: number;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuizWithQuestions extends Quiz {
  questions: Question[];
}

export type TimerPreset = 0 | 10 | 15 | 20 | 30 | 45 | 60 | number;

export type PlayMode = 'catechist' | 'two-teams';

export interface GameSettings {
  /** Time per question in seconds. 0 means unlimited */
  timePerQuestion: number;
  autoStartTimer: boolean;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  playMode: PlayMode;
  teamAName: string;
  teamBName: string;
  // Audio & visual effects
  bgmEnabled: boolean;
  countdownSoundEnabled: boolean;
  revealSoundEnabled: boolean;
  confettiEnabled: boolean;
  starEffectEnabled: boolean;
  transitionAnimationEnabled: boolean;
  shakeOnTimeoutEnabled: boolean;
  volume: number; // 0 to 1
  reduceMotion: boolean;
  theme: AppThemeId;
}

/**
 * Game State Machine states according to Section 7:
 * - 'idle': Not started
 * - 'displaying_question': State 1 - Showing question & 4 options, no answer revealed
 * - 'waiting_for_answer': State 2 - Child picked an option (highlighted by catechist, not revealed yet)
 * - 'answer_revealed': State 3 - Catechist clicked "HIỆN ĐÁP ÁN ĐÚNG"
 * - 'completed': State 5 - Finished all questions
 */
export type GamePhase =
  | 'idle'
  | 'displaying_question'
  | 'waiting_for_answer'
  | 'answer_revealed'
  | 'completed';

export interface PlayableQuestion {
  id: string;
  originalQuestionId: string;
  content: string;
  imageUrl?: string;
  /** The 4 options displayed as A, B, C, D on screen (may be shuffled) */
  options: Record<OptionKey, string>;
  /** Mapping from displayed key (A/B/C/D) to original key */
  keyMapping: Record<OptionKey, OptionKey>;
  /** Which displayed key (A/B/C/D) is the true correct answer after any option shuffling */
  correctDisplayKey: OptionKey;
  explanation?: string;
  bibleVerse?: string;
  difficulty: DifficultyLevel;
  points: number;
}

export interface SavedGameSession {
  quizId: string;
  quizTitle: string;
  quizCategory: string;
  playableQuestions: PlayableQuestion[];
  currentIndex: number;
  phase: GamePhase;
  selectedOption: OptionKey | null;
  isTimeout: boolean;
  remainingTime: number;
  isTimerRunning: boolean;
  settings: GameSettings;
  teamAScore: number;
  teamBScore: number;
  activeTeam: 'A' | 'B' | null;
  savedAt: string;
}

export interface ImportRowError {
  row: number;
  field: string;
  message: string;
}

export interface ImportResult {
  validQuestions: Omit<Question, 'id' | 'quizId' | 'createdAt' | 'updatedAt'>[];
  errors: ImportRowError[];
}
