import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
  ExtractedPageResult,
  RegenerateAction,
  TokenUsageSummary,
} from '@/types/aiQuiz';
import { DifficultyLevel, OptionKey } from '@/types/quiz';

const CLIENT_SESSION_KEY = 'little_faith_ai_client_session_v1';
const ACCESS_CODE_SESSION_KEY = 'little_faith_ai_access_code_v1';

export function getOrCreateClientSessionId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_SESSION_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ses-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_SESSION_KEY, generated);
    return generated;
  } catch {
    return `ses-mem-${Date.now()}`;
  }
}

export function getStoredAccessCode(): string {
  try {
    return sessionStorage.getItem(ACCESS_CODE_SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAccessCode(code: string): void {
  try {
    if (code.trim()) {
      sessionStorage.setItem(ACCESS_CODE_SESSION_KEY, code.trim());
    } else {
      sessionStorage.removeItem(ACCESS_CODE_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface RemainingBatchQuota {
  totalQuestions: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
}

export class AiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly userMessage: string,
    public readonly retryAfterSec?: number,
    public readonly partialQuestions?: AiGeneratedQuestionDraft[],
    public readonly remainingQuota?: RemainingBatchQuota
  ) {
    super(userMessage);
    this.name = 'AiClientError';
  }
}

interface ApiTokenUsagePayload {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  model?: string;
}

export interface RawApiQuestionPayload {
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: OptionKey;
  explanation?: string;
  difficulty?: DifficultyLevel;
  suggestedCategory?: string;
  bibleVerse?: string;
  sourcePage?: number;
  sourceBlockId?: string;
  sourceExcerpt?: string;
  reviewStatus?: 'verified' | 'needs_review';
  evidenceVerified?: boolean;
  qualityWarnings?: string[];
}

export function mapApiQuestionToDraft(
  q: RawApiQuestionPayload,
  defaultCategory: string
): AiGeneratedQuestionDraft {
  return {
    localId: `aiq-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    content: q.content,
    optionA: q.optionA,
    optionB: q.optionB,
    optionC: q.optionC,
    optionD: q.optionD,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation || '',
    bibleVerse: q.bibleVerse || '',
    difficulty: q.difficulty || 'Dễ',
    points: q.difficulty === 'Khó' ? 20 : q.difficulty === 'Trung bình' ? 15 : 10,
    category: q.suggestedCategory || defaultCategory,
    imageUrl: '',
    sourcePage: Number(q.sourcePage ?? 0),
    sourceBlockId: q.sourceBlockId || '',
    sourceExcerpt: q.sourceExcerpt || '',
    reviewStatus: q.reviewStatus === 'verified' ? 'verified' : 'needs_review',
    evidenceVerified: Boolean(q.evidenceVerified),
    qualityWarnings: Array.isArray(q.qualityWarnings) ? q.qualityWarnings : [],
    manuallyEdited: false,
    aiGenerated: true,
  };
}

async function postAiJson<T>(
  endpoint: string,
  payload: unknown,
  accessCode?: string,
  signal?: AbortSignal
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AiClientError(
      0,
      'OFFLINE',
      'Thiết bị đang mất kết nối mạng. Dữ liệu bản nháp của bạn vẫn an toàn, hãy kết nối lại rồi thử tiếp.'
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Client-Session-Id': getOrCreateClientSessionId(),
  };

  const effectiveCode = (accessCode ?? getStoredAccessCode()).trim();
  if (effectiveCode) {
    headers['X-AI-Access-Code'] = effectiveCode;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError(
        499,
        'ABORTED',
        'Đã hủy yêu cầu AI theo thao tác của bạn.'
      );
    }
    throw new AiClientError(
      0,
      'NETWORK_ERROR',
      'Không thể kết nối đến máy chủ AI. Vui lòng kiểm tra Internet rồi thử lại.'
    );
  }

  const data = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!response.ok) {
    const serverMsg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : 'Yêu cầu AI không thành công. Vui lòng thử lại.';
    const code = typeof data.code === 'string' ? data.code : `HTTP_${response.status}`;
    const retryAfterSec =
      typeof data.retryAfterSec === 'number' ? data.retryAfterSec : undefined;
    const rawPartial = Array.isArray(data.partialQuestions)
      ? (data.partialQuestions as RawApiQuestionPayload[])
      : undefined;
    const partialDrafts = rawPartial
      ? rawPartial.map((q) => mapApiQuestionToDraft(q, 'Kiến thức giáo lý tổng hợp'))
      : undefined;
    const remainingQuota =
      data.remainingQuota && typeof data.remainingQuota === 'object'
        ? (data.remainingQuota as RemainingBatchQuota)
        : undefined;

    throw new AiClientError(
      response.status,
      code,
      serverMsg,
      retryAfterSec,
      partialDrafts,
      remainingQuota
    );
  }

  return data as T;
}

export function mergeTokenUsage(
  current: TokenUsageSummary,
  delta?: ApiTokenUsagePayload
): TokenUsageSummary {
  if (!delta) return current;
  return {
    promptTokens: current.promptTokens + Number(delta.promptTokens ?? 0),
    completionTokens:
      current.completionTokens + Number(delta.completionTokens ?? 0),
    totalTokens: current.totalTokens + Number(delta.totalTokens ?? 0),
    callsCount: current.callsCount + 1,
    lastModel: delta.model || current.lastModel,
  };
}

export async function generateQuestionsFromContent(params: {
  extractedPages: ExtractedPageResult[];
  config: AiQuizConfig;
  accessCode?: string;
  signal?: AbortSignal;
  existingQuestions?: AiGeneratedQuestionDraft[];
  quotaOverride?: RemainingBatchQuota;
}): Promise<{
  sufficientContent: boolean;
  insufficientReason: string;
  suggestedMaxQuestions: number;
  questions: AiGeneratedQuestionDraft[];
  tokenUsage?: ApiTokenUsagePayload;
  model?: string;
}> {
  const {
    extractedPages,
    config,
    accessCode,
    signal,
    existingQuestions = [],
    quotaOverride,
  } = params;

  const selectedPageNumbers =
    config.pageSelectionMode === 'range' && config.selectedPages.length > 0
      ? config.selectedPages
      : extractedPages.map((p) => p.pageNumber);

  const pageRangeLabel =
    selectedPageNumbers.length === extractedPages.length
      ? 'Tất cả trang'
      : `Trang ${selectedPageNumbers.join(', ')}`;

  const effectiveQuota = quotaOverride ?? {
    totalQuestions: config.totalQuestions,
    easyCount: config.easyCount,
    mediumCount: config.mediumCount,
    hardCount: config.hardCount,
  };

  let res: {
    sufficientContent: boolean;
    insufficientReason: string;
    suggestedMaxQuestions: number;
    questions: RawApiQuestionPayload[];
    tokenUsage?: ApiTokenUsagePayload;
    model?: string;
  };

  try {
    res = await postAiJson<{
      sufficientContent: boolean;
      insufficientReason: string;
      suggestedMaxQuestions: number;
      questions: RawApiQuestionPayload[];
      tokenUsage?: ApiTokenUsagePayload;
      model?: string;
    }>(
      '/api/ai/generate',
      {
        extractedPages: extractedPages.map((p) => ({
          pageNumber: p.pageNumber,
          lessonTitle: p.lessonTitle,
          mainSummary: p.mainSummary,
          blocks: p.blocks,
          keyPoints: p.keyPoints,
          catechismTerms: p.catechismTerms,
          quotes: p.quotes,
          uncertainSegments: p.uncertainSegments,
          hasUnreadableParts: p.hasUnreadableParts,
        })),
        selectedPageNumbers,
        ...(existingQuestions.length > 0
          ? {
              existingQuestionContents: existingQuestions.map((q) => q.content),
            }
          : {}),
        config: {
          totalQuestions: effectiveQuota.totalQuestions,
          easyCount: effectiveQuota.easyCount,
          mediumCount: effectiveQuota.mediumCount,
          hardCount: effectiveQuota.hardCount,
          ageGroup: config.recommendedAge,
          pageRangeLabel,
          focusTopic: config.focusTopic,
          strictness: config.strictness,
          difficultyOrder: config.difficultyOrder,
        },
      },
      accessCode,
      signal
    );
  } catch (err) {
    if (err instanceof AiClientError && err.partialQuestions?.length) {
      const mergedPartials = [
        ...existingQuestions,
        ...err.partialQuestions.map((q) => ({
          ...q,
          category: q.category || config.category,
        })),
      ];
      throw new AiClientError(
        err.status,
        err.code,
        err.userMessage,
        err.retryAfterSec,
        mergedPartials,
        err.remainingQuota
      );
    }
    throw err;
  }

  const newlyMapped = (res.questions || []).map((q) =>
    mapApiQuestionToDraft(q, config.category)
  );
  const combinedQuestions = [...existingQuestions, ...newlyMapped];

  return {
    sufficientContent: res.sufficientContent,
    insufficientReason: res.insufficientReason || '',
    suggestedMaxQuestions: Number(res.suggestedMaxQuestions ?? 0),
    questions: combinedQuestions,
    tokenUsage: res.tokenUsage,
    model: res.model,
  };
}

export async function regenerateSingleQuestion(params: {
  extractedPages: ExtractedPageResult[];
  currentQuestion: AiGeneratedQuestionDraft;
  action: RegenerateAction;
  ageGroup: AiQuizConfig['recommendedAge'];
  strictness: AiQuizConfig['strictness'];
  defaultCategory: string;
  existingQuestionContents: string[];
  accessCode?: string;
  signal?: AbortSignal;
}): Promise<{
  question: AiGeneratedQuestionDraft;
  tokenUsage?: ApiTokenUsagePayload;
}> {
  const {
    extractedPages,
    currentQuestion,
    action,
    ageGroup,
    strictness,
    defaultCategory,
    existingQuestionContents,
    accessCode,
    signal,
  } = params;

  const res = await postAiJson<{
    question: RawApiQuestionPayload;
    tokenUsage?: ApiTokenUsagePayload;
  }>(
    '/api/ai/regenerate',
    {
      extractedPages: extractedPages.map((p) => ({
        pageNumber: p.pageNumber,
        lessonTitle: p.lessonTitle,
        mainSummary: p.mainSummary,
        blocks: p.blocks,
        keyPoints: p.keyPoints,
        catechismTerms: p.catechismTerms,
        quotes: p.quotes,
        uncertainSegments: p.uncertainSegments,
        hasUnreadableParts: p.hasUnreadableParts,
      })),
      currentQuestion: {
        content: currentQuestion.content,
        optionA: currentQuestion.optionA,
        optionB: currentQuestion.optionB,
        optionC: currentQuestion.optionC,
        optionD: currentQuestion.optionD,
        correctAnswer: currentQuestion.correctAnswer,
        explanation: currentQuestion.explanation,
        difficulty: currentQuestion.difficulty,
        bibleVerse: currentQuestion.bibleVerse,
        sourcePage: currentQuestion.sourcePage,
        sourceBlockId: currentQuestion.sourceBlockId,
        sourceExcerpt: currentQuestion.sourceExcerpt,
      },
      action,
      targetDifficulty: currentQuestion.difficulty,
      ageGroup,
      strictness,
      existingQuestionContents,
    },
    accessCode,
    signal
  );

  return {
    question: mapApiQuestionToDraft(res.question, defaultCategory),
    tokenUsage: res.tokenUsage,
  };
}

export interface IllustrationRequestItem {
  id: string;
  title: string;
  content?: string;
  style?: 'bright' | 'calm' | 'simple';
}

export interface GeneratedIllustrationResult {
  id: string;
  imageDataUrl: string;
  altText: string;
}

export async function generateAiIllustrations(params: {
  items: IllustrationRequestItem[];
  accessCode?: string;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number) => void;
  onBatchReady?: (batchResults: GeneratedIllustrationResult[]) => void;
}): Promise<GeneratedIllustrationResult[]> {
  const { items, accessCode, signal, onProgress, onBatchReady } = params;
  if (!items.length) return [];

  const results: GeneratedIllustrationResult[] = [];
  const chunkSize = 15;

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const res = await postAiJson<{
      illustrations: GeneratedIllustrationResult[];
    }>(
      '/api/ai/illustration',
      { items: chunk },
      accessCode,
      signal
    );
    const batchItems = res.illustrations || [];
    results.push(...batchItems);
    onBatchReady?.(batchItems);
    onProgress?.(Math.min(items.length, i + chunk.length), items.length);
  }

  return results;
}
