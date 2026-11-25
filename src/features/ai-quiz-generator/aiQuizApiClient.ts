import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
  ExtractedPageResult,
  ExtractionRunMetrics,
  ExtractionSourceType,
  OcrProviderPreference,
  ProviderComparisonResponse,
  RegenerateAction,
  TokenUsageSummary,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { DifficultyLevel, OptionKey } from '@/types/quiz';
import { buildLocalExtractedPageFromPdfText } from './documentProcessor';
import {
  buildExtractedPageFromOcr,
  evaluateOcrQuality,
} from './ocrQualityEvaluator';
import { OcrRunnerFn } from './tesseractOcrService';
import { ApiRequestQueue } from './apiRequestQueue';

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

export class AiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly userMessage: string,
    public readonly retryAfterSec?: number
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

    throw new AiClientError(response.status, code, serverMsg, retryAfterSec);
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

export async function extractPagesInBatches(params: {
  pages: UploadedSourcePage[];
  cache: Record<string, ExtractedPageResult>;
  provider?: OcrProviderPreference;
  accessCode?: string;
  signal?: AbortSignal;
  sleepFn?: (ms: number, signal?: AbortSignal) => Promise<void>;
  runOcrFn?: OcrRunnerFn;
  onProgress?: (completed: number, total: number, statusLabel: string) => void;
  onPartialSave?: (
    partialExtractedPages: ExtractedPageResult[],
    updatedCache: Record<string, ExtractedPageResult>,
    stepTokenUsage?: ApiTokenUsagePayload
  ) => void;
}): Promise<{
  extractedPages: ExtractedPageResult[];
  updatedCache: Record<string, ExtractedPageResult>;
  tokenUsageDelta: TokenUsageSummary;
  metrics: ExtractionRunMetrics;
}> {
  const {
    pages,
    cache,
    provider = 'auto',
    accessCode,
    signal,
    sleepFn,
    runOcrFn,
    onProgress,
    onPartialSave,
  } = params;

  const startedAt = Date.now();
  const updatedCache: Record<string, ExtractedPageResult> = { ...cache };
  const resultMap = new Map<number, ExtractedPageResult>();
  const ocrCandidateQueue: UploadedSourcePage[] = [];

  let cacheHitPages = 0;
  let pdfTextPages = 0;
  let ocrPassedPages = 0;
  let visionFallbackPages = 0;

  const getCacheKey = (p: UploadedSourcePage): string =>
    provider === 'auto' ? p.contentHash : `${provider}:${p.contentHash}`;

  for (const page of pages) {
    const cached = updatedCache[getCacheKey(page)] ?? (provider === 'auto' ? updatedCache[page.contentHash] : undefined);
    if (cached) {
      cacheHitPages++;
      resultMap.set(page.pageNumber, {
        ...cached,
        pageNumber: page.pageNumber,
        extractionSource: cached.extractionSource ?? 'cache',
        blocks: cached.blocks.map((b) => ({
          ...b,
          pageNumber: page.pageNumber,
        })),
      });
      continue;
    }

    if (page.extractionMode === 'pdf_text' && page.extractedPdfText) {
      pdfTextPages++;
      const localResult = buildLocalExtractedPageFromPdfText(page);
      updatedCache[page.contentHash] = localResult;
      resultMap.set(page.pageNumber, localResult);
      continue;
    }

    ocrCandidateQueue.push(page);
  }

  const snapshotOrdered = (): ExtractedPageResult[] =>
    pages
      .map((p) => resultMap.get(p.pageNumber))
      .filter((p): p is ExtractedPageResult => Boolean(p));

  if (resultMap.size > 0) {
    onPartialSave?.(snapshotOrdered(), { ...updatedCache });
  }

  let completedCount = resultMap.size;
  const totalCount = pages.length;
  onProgress?.(
    completedCount,
    totalCount,
    ocrCandidateQueue.length === 0
      ? 'Đã xong từ bộ nhớ đệm & PDF văn bản...'
      : `Đang chuẩn bị đọc ${ocrCandidateQueue.length} trang bằng AI chuyên dụng...`
  );

  // Optional injected OCR runner (used only in controlled benchmark tests, NOT default flow)
  const visionQueue: UploadedSourcePage[] = [];
  if (runOcrFn) {
    for (const page of ocrCandidateQueue) {
      if (signal?.aborted) {
        throw new AiClientError(
          499,
          'ABORTED',
          'Đã hủy yêu cầu đọc tài liệu theo thao tác của bạn.'
        );
      }
      const rawOcr = await runOcrFn(page, (statusText) =>
        onProgress?.(completedCount, totalCount, statusText)
      );
      const evaluation = evaluateOcrQuality(rawOcr);
      if (evaluation.passed) {
        ocrPassedPages++;
        const ocrResult = buildExtractedPageFromOcr(
          page.pageNumber,
          page.sourceFileName,
          rawOcr,
          evaluation
        );
        updatedCache[getCacheKey(page)] = ocrResult;
        resultMap.set(page.pageNumber, ocrResult);
        completedCount++;
        onPartialSave?.(snapshotOrdered(), { ...updatedCache });
      } else {
        visionQueue.push(page);
      }
    }
  } else {
    visionQueue.push(...ocrCandidateQueue);
  }

  let tokenUsageDelta: TokenUsageSummary = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    callsCount: 0,
  };

  // Dedicated Document AI OCR queue (Mistral OCR / Gemini Vision, with Groq fallback if unconfigured)
  const queue = new ApiRequestQueue({
    maxConcurrency: 1,
    minIntervalMs: sleepFn ? 0 : 250,
    maxRateLimitRetries: 2,
    sleepFn,
  });

  const providerLabel =
    provider === 'mistral'
      ? 'Mistral OCR'
      : provider === 'gemini'
        ? 'Gemini Vision'
        : 'AI đọc tài liệu';

  for (const srcPage of visionQueue) {
    onProgress?.(
      completedCount,
      totalCount,
      `${providerLabel} đang đọc trang ${srcPage.pageNumber}...`
    );

    const res = await queue.enqueue(
      () =>
        postAiJson<{
          pages: ExtractedPageResult[];
          tokenUsage?: ApiTokenUsagePayload;
          provider?: 'mistral' | 'gemini' | 'groq';
        }>(
          '/api/ai/extract',
          {
            provider,
            pages: [
              {
                pageNumber: srcPage.pageNumber,
                mimeType: srcPage.mimeType,
                imageDataUrl: srcPage.imageDataUrl,
              },
            ],
          },
          accessCode,
          signal
        ),
      {
        signal,
        onRateLimitWait: (waitSec) => {
          onProgress?.(
            completedCount,
            totalCount,
            `Chạm giới hạn lượt gọi — đang đợi ${waitSec} giây để đọc tiếp trang ${srcPage.pageNumber}...`
          );
        },
      }
    );

    tokenUsageDelta = mergeTokenUsage(tokenUsageDelta, res.tokenUsage);

    const extracted =
      res.pages.find((ep) => ep.pageNumber === srcPage.pageNumber) ||
      res.pages[0];
    if (extracted) {
      const mappedSource: ExtractionSourceType =
        res.provider === 'mistral'
          ? 'mistral_ocr'
          : res.provider === 'gemini'
            ? 'gemini_vision'
            : 'groq_vision';
      const tagged: ExtractedPageResult = {
        ...extracted,
        extractionSource: mappedSource,
      };
      updatedCache[getCacheKey(srcPage)] = tagged;
      if (provider === 'auto') {
        updatedCache[srcPage.contentHash] = tagged;
      }
      resultMap.set(srcPage.pageNumber, tagged);
      visionFallbackPages++;
    }

    completedCount++;
    onPartialSave?.(snapshotOrdered(), { ...updatedCache }, res.tokenUsage);
    onProgress?.(
      completedCount,
      totalCount,
      `Đã đọc ${completedCount}/${totalCount} trang`
    );
  }

  const metrics: ExtractionRunMetrics = {
    durationMs: Date.now() - startedAt,
    totalPages: pages.length,
    pdfTextPages,
    ocrPassedPages,
    visionFallbackPages,
    cacheHitPages,
    stitchedBatches: 0,
    requestCount: queue.requestCount,
    errorCount: queue.errorCount,
    retryCount: queue.retryCount,
    promptTokens: tokenUsageDelta.promptTokens,
    completionTokens: tokenUsageDelta.completionTokens,
    totalTokens: tokenUsageDelta.totalTokens,
  };

  return {
    extractedPages: snapshotOrdered(),
    updatedCache,
    tokenUsageDelta,
    metrics,
  };
}

export async function compareOcrProviders(params: {
  page: UploadedSourcePage;
  accessCode?: string;
  signal?: AbortSignal;
}): Promise<ProviderComparisonResponse> {
  return postAiJson<ProviderComparisonResponse>(
    '/api/ai/compare-ocr',
    {
      page: {
        pageNumber: params.page.pageNumber,
        mimeType: params.page.mimeType,
        imageDataUrl: params.page.imageDataUrl,
      },
    },
    params.accessCode,
    params.signal
  );
}

export async function generateQuestionsFromContent(params: {
  extractedPages: ExtractedPageResult[];
  config: AiQuizConfig;
  accessCode?: string;
  signal?: AbortSignal;
}): Promise<{
  sufficientContent: boolean;
  insufficientReason: string;
  suggestedMaxQuestions: number;
  questions: AiGeneratedQuestionDraft[];
  tokenUsage?: ApiTokenUsagePayload;
  model?: string;
}> {
  const { extractedPages, config, accessCode, signal } = params;

  const selectedPageNumbers =
    config.pageSelectionMode === 'range' && config.selectedPages.length > 0
      ? config.selectedPages
      : extractedPages.map((p) => p.pageNumber);

  const pageRangeLabel =
    selectedPageNumbers.length === extractedPages.length
      ? 'Tất cả trang'
      : `Trang ${selectedPageNumbers.join(', ')}`;

  const res = await postAiJson<{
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
      config: {
        totalQuestions: config.totalQuestions,
        easyCount: config.easyCount,
        mediumCount: config.mediumCount,
        hardCount: config.hardCount,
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

  return {
    sufficientContent: res.sufficientContent,
    insufficientReason: res.insufficientReason || '',
    suggestedMaxQuestions: Number(res.suggestedMaxQuestions ?? 0),
    questions: (res.questions || []).map((q) =>
      mapApiQuestionToDraft(q, config.category)
    ),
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
