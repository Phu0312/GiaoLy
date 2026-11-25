export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type DifficultyLevel = 'Dễ' | 'Trung bình' | 'Khó';

export type AgeGroup =
  | '7–8 tuổi (Khai tâm)'
  | '8–9 tuổi (Rước lễ)'
  | '9–10 tuổi (Thêm sức)'
  | '7–10 tuổi (Chung)';

export type AppThemeId =
  | 'little-angel'
  | 'garden-of-eden'
  | 'rainbow-love'
  | 'star-of-faith'
  | 'liturgical-advent'
  | 'liturgical-christmas'
  | 'liturgical-lent'
  | 'liturgical-easter'
  | 'liturgical-ordinary';

export type LiturgicalSeasonId =
  | 'default'
  | 'advent'
  | 'christmas'
  | 'lent'
  | 'easter'
  | 'ordinary';

export type GameModeId =
  | 'classic-quiz'
  | 'mystery-tiles'
  | 'lucky-wheel'
  | 'mount-sinai';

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
  liturgicalSeason?: LiturgicalSeasonId;
  angelGreeting?: string;
  completionBadge?: string;
  suggestedCategories?: string[];
  gentleMode?: boolean;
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

export type AiReviewStatus = 'verified' | 'needs_review' | 'manual';

export interface QuestionAiSource {
  lessonNumber?: number;
  sourceSlide?: number;
  sourcePage?: number;
  sourceExcerpt?: string;
  sourceBlockId?: string;
  reviewStatus?: AiReviewStatus;
  aiGenerated?: boolean;
  manuallyEdited?: boolean;
  evidenceVerified?: boolean;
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
  category?: string;
  aiSource?: QuestionAiSource;
  createdAt: string;
  updatedAt: string;
}

export interface QuizAiMeta {
  createdFromAi: boolean;
  sourceDocumentNames?: string[];
  modelUsed?: string;
  generatedAt: string;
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
  aiGeneratedMeta?: QuizAiMeta;
  createdAt: string;
  updatedAt: string;
}

export interface QuizWithQuestions extends Quiz {
  questions: Question[];
}

export type TimerPreset = 0 | 10 | 15 | 20 | 30 | 45 | 60 | number;

export type PlayMode = 'catechist' | 'two-teams';

// ==========================================
// ANGEL MASCOT TYPES (PHẦN VII)
// ==========================================
export type AngelMoodState =
  | 'welcome'
  | 'waiting'
  | 'thinking'
  | 'cheering'
  | 'celebrating'
  | 'encouraging'
  | 'goodbye';

export type AngelPosition = 'bottom-left' | 'bottom-right' | 'top-right';
export type AngelSize = 'sm' | 'md' | 'lg';
export type AngelFrequency = 'always' | 'milestones';

export interface AngelMascotConfig {
  enabled: boolean;
  showDialogue: boolean;
  position: AngelPosition;
  size: AngelSize;
  animationEnabled: boolean;
  animate?: boolean;
  frequency: AngelFrequency;
}

// ==========================================
// SURPRISE GIFT BOX TYPES (PHẦN IX)
// ==========================================
export type GiftTriggerMode =
  | 'manual'
  | 'every-3'
  | 'every-5'
  | 'milestone'
  | 'end-of-game';

export type GiftBoxStatus = 'closed' | 'opening' | 'opened' | 'claimed';

export type GiftRewardType =
  | 'applause'
  | 'star-1'
  | 'star-2'
  | 'star-3'
  | 'bonus-question'
  | 'angel-blessing'
  | 'fun-challenge'
  | 'short-song-prayer';

export interface GiftRewardItem {
  id: string;
  type: GiftRewardType;
  label: string;
  title: string;
  description: string;
  icon: string;
  starsEarned?: number;
  isBonusQuestion?: boolean;
}

export interface SurpriseGiftConfig {
  enabled: boolean;
  triggerMode: GiftTriggerMode;
  soundEnabled: boolean;
  effectEnabled: boolean;
  bonusQuestionEnabled?: boolean;
  enabledRewardTypes?: GiftRewardType[];
  rewards: GiftRewardItem[];
}

// ==========================================
// MYSTERY TILES TYPES (PHẦN IV)
// ==========================================
export type TileStatus = 'closed' | 'selected' | 'open' | 'completed';

export interface MysteryTileItem {
  id: string;
  tileNumber: number; // 1-indexed display number
  number: number; // alias for 1-indexed display number
  questionIndex: number | null; // Index into playableQuestions
  status: TileStatus;
  colorVariant?: 'blue' | 'pink' | 'yellow' | 'green' | 'purple';
}

export interface MysteryTilesConfig {
  tileCount: number; // 6, 9, 12, 16, or custom
  allowRepeatQuestions: boolean;
  secretPictureEnabled: boolean;
  secretPictureId?: string;
  secretPictureUrl: string;
  secretPictureTitle: string;
  secretPictureDescription: string;
}

// ==========================================
// LUCKY WHEEL TYPES (PHẦN V)
// ==========================================
export type WheelSubMode = 'question-number' | 'topic' | 'reward';

export interface WheelSegment {
  id: string;
  label: string;
  shortLabel?: string;
  color: string;
  textColor?: string;
  questionIndex: number | null;
  topicCategory?: string;
  category?: string;
  rewardType?: GiftRewardType;
  completed: boolean;
  disabled?: boolean;
}

export interface LuckyWheelConfig {
  subMode: WheelSubMode;
  removeAfterSpin: boolean;
  noRepeatQuestions?: boolean;
  spinDurationMs: number;
  spinSoundEnabled?: boolean;
  customTopics: string[];
  customRewards: string[];
}

// ==========================================
// MOUNT SINAI ADVENTURE TYPES (PHẦN VI)
// ==========================================
export type SinaiStationStatus = 'locked' | 'current' | 'completed';

export interface SinaiStation {
  id: string;
  index: number; // 0-indexed
  stationNumber: number; // 1-indexed
  number: number; // alias for 1-indexed
  title: string;
  name: string;
  milestoneTitle?: string;
  milestoneIcon?: string;
  isSpecialMilestone: boolean;
  x: number;
  y: number;
  xPercent: number;
  yPercent: number;
  questionIndex: number;
  status: SinaiStationStatus;
}

export interface MountSinaiConfig {
  stationCount: number; // 5, 10, 15, or 0 (= match question count)
  wrongAnswerPolicy: 'stay' | 'learn_and_advance';
  soundEnabled: boolean;
  showLabels: boolean;
}

export interface GameSettings {
  /** Selected Game Mode */
  gameMode: GameModeId;
  /** Liturgical Season Theme */
  liturgicalSeason: LiturgicalSeasonId;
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
  wheelSoundEnabled: boolean;
  giftSoundEnabled: boolean;
  confettiEnabled: boolean;
  starEffectEnabled: boolean;
  transitionAnimationEnabled: boolean;
  shakeOnTimeoutEnabled: boolean;
  volume: number; // 0 to 1
  reduceMotion: boolean;
  theme: AppThemeId;
  // Sub-module configurations
  angelMascot: AngelMascotConfig;
  surpriseGift: SurpriseGiftConfig;
  mysteryTiles: MysteryTilesConfig;
  luckyWheel: LuckyWheelConfig;
  mountSinai: MountSinaiConfig;
}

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
  /** Category of the question if available */
  category?: string;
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

export interface ModeSpecificProgress {
  /** Mystery Tiles state */
  tiles: MysteryTileItem[];
  activeTileId: string | null;
  secretPictureCompleted: boolean;

  /** Lucky Wheel state */
  wheelSegments: WheelSegment[];
  activeSegmentId: string | null;
  wheelRotationDeg: number;
  isWheelSpinning: boolean;
  lastWheelRewardLabel: string | null;

  /** Mount Sinai state */
  sinaiStations: SinaiStation[];
  currentStationIndex: number;
  sinaiJourneyCompleted: boolean;

  /** Shared modal state for Board / Wheel / Map modes */
  activeQuestionModalOpen: boolean;

  /** Surprise Gift Box & question counter */
  claimedGiftIds: string[];
  completedQuestionCount: number;
}

export interface SavedGameSession {
  schemaVersion?: number;
  quizId: string;
  quizTitle: string;
  quizCategory: string;
  gameMode?: GameModeId;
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
  modeProgress?: ModeSpecificProgress;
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
