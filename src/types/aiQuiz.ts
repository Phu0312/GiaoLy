import {
  AgeGroup,
  AiReviewStatus,
  DEFAULT_CATEGORIES,
  DifficultyLevel,
  OptionKey,
} from '@/types/quiz';

export type SourceMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface UploadedSourcePage {
  id: string;
  pageNumber: number;
  sourceFileName: string;
  sourceType: 'image' | 'pdf';
  originalPdfPage?: number;
  mimeType: SourceMimeType;
  imageDataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  rotation: number;
  blurScore: number;
  isBlurryWarning: boolean;
  extractedPdfText?: string;
  extractionMode: 'vision' | 'pdf_text';
  contentHash: string;
  byteSize: number;
}

export type ExtractedBlockKind =
  | 'title'
  | 'paragraph'
  | 'key_point'
  | 'term'
  | 'quote'
  | 'uncertain';

export interface ExtractedContentBlock {
  id: string;
  pageNumber: number;
  kind: ExtractedBlockKind;
  text: string;
  needsReview: boolean;
}

export type OcrProviderPreference = 'auto' | 'mistral' | 'gemini';
export type ConcreteOcrProvider = 'mistral' | 'gemini';

export type ExtractionSourceType =
  | 'pdf_text'
  | 'mistral_ocr'
  | 'gemini_vision'
  | 'tesseract_ocr'
  | 'groq_vision'
  | 'cache';

export interface ProviderReadMetricEntry {
  provider: ConcreteOcrProvider | 'groq';
  model: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  vietnameseQualityScore: number;
  vietnameseDiacriticRatio: number;
  abnormalCharRatio: number;
  readableWordCount: number;
  uncertainBlockCount: number;
  error?: string;
}

export interface ProviderComparisonEntry {
  provider: ConcreteOcrProvider;
  configured: boolean;
  ok: boolean;
  page?: ExtractedPageResult;
  metrics?: ProviderReadMetricEntry;
  error?: string;
}

export interface ProviderComparisonResponse {
  pageNumber: number;
  mistral: ProviderComparisonEntry;
  gemini: ProviderComparisonEntry;
  recommendedProvider: ConcreteOcrProvider | null;
  summaryVi: string;
}

export interface OcrQualitySummary {
  score: number;
  confidence: number;
  abnormalCharRatio: number;
  structureScore: number;
  passed: boolean;
  reasons: string[];
}

export interface ExtractionRunMetrics {
  durationMs: number;
  totalPages: number;
  pdfTextPages: number;
  ocrPassedPages: number;
  visionFallbackPages: number;
  cacheHitPages: number;
  stitchedBatches: number;
  requestCount: number;
  errorCount: number;
  retryCount: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ExtractedPageResult {
  pageNumber: number;
  lessonTitle: string;
  mainSummary: string;
  blocks: ExtractedContentBlock[];
  keyPoints: string[];
  catechismTerms: string[];
  quotes: string[];
  uncertainSegments: string[];
  hasUnreadableParts: boolean;
  editedByUser?: boolean;
  extractionSource?: ExtractionSourceType;
  ocrQuality?: OcrQualitySummary;
}

export type StrictnessMode = 'strict_book' | 'expanded_catechism';
export type DifficultyOrderMode = 'easy_to_hard' | 'mixed';

export interface AiQuizConfig {
  quizTitle: string;
  category: string;
  recommendedAge: AgeGroup;
  totalQuestions: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  pageSelectionMode: 'all' | 'range';
  selectedPages: number[];
  focusTopic: string;
  strictness: StrictnessMode;
  difficultyOrder: DifficultyOrderMode;
}

export const DEFAULT_AI_QUIZ_CONFIG: AiQuizConfig = {
  quizTitle: '',
  category: DEFAULT_CATEGORIES[1],
  recommendedAge: '7–10 tuổi (Chung)',
  totalQuestions: 10,
  easyCount: 5,
  mediumCount: 3,
  hardCount: 2,
  pageSelectionMode: 'all',
  selectedPages: [],
  focusTopic: '',
  strictness: 'strict_book',
  difficultyOrder: 'easy_to_hard',
};

export interface AiGeneratedQuestionDraft {
  localId: string;
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: OptionKey;
  explanation: string;
  bibleVerse: string;
  difficulty: DifficultyLevel;
  points: number;
  category: string;
  imageUrl: string;
  sourcePage: number;
  sourceBlockId: string;
  sourceExcerpt: string;
  reviewStatus: AiReviewStatus;
  evidenceVerified: boolean;
  qualityWarnings: string[];
  manuallyEdited: boolean;
  aiGenerated: boolean;
}

export interface TokenUsageSummary {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  callsCount: number;
  lastModel?: string;
}

export interface InsufficientContentInfo {
  sufficient: boolean;
  reason: string;
  suggestedMaxQuestions: number;
}

export interface AiQuizDraftRecord {
  id: string;
  step: 1 | 2 | 3;
  consentAccepted: boolean;
  pages: UploadedSourcePage[];
  extractedPages: ExtractedPageResult[];
  extractCache: Record<string, ExtractedPageResult>;
  config: AiQuizConfig;
  questions: AiGeneratedQuestionDraft[];
  insufficientContentInfo: InsufficientContentInfo | null;
  tokenUsage: TokenUsageSummary;
  updatedAt: string;
}

export type RegenerateAction =
  | 'regenerate_full'
  | 'simpler_wording'
  | 'new_distractors';
