import { z } from 'zod';
import { extractedPageSchema } from '../schemas.js';

export type ExtractedPage = z.infer<typeof extractedPageSchema>;

export type OcrProviderPreference = 'auto' | 'mistral' | 'gemini';
export type ConcreteOcrProvider = 'mistral' | 'gemini';

export interface DocumentPageImageInput {
  pageNumber: number;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  imageDataUrl: string;
}

export interface DocumentReadMetrics {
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

export interface DocumentReadResult {
  page: ExtractedPage;
  metrics: DocumentReadMetrics;
}

export interface DocumentAdapterCallOptions {
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
  apiKey?: string;
  model?: string;
}

export interface DocumentReaderAdapter {
  readonly id: ConcreteOcrProvider;
  isConfigured(): boolean;
  getModelName(): string;
  readPage(
    input: DocumentPageImageInput,
    options?: DocumentAdapterCallOptions
  ): Promise<DocumentReadResult>;
}

const STANDARD_VI_CHAR_REGEX = /^[\p{L}\p{N}.,;:!?()[\]"'“”‘’\-–—/+*%°]$/u;
const VIETNAMESE_DIACRITIC_CHAR_REGEX =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

export function computeVietnamesePageQuality(page: ExtractedPage): {
  vietnameseQualityScore: number;
  vietnameseDiacriticRatio: number;
  abnormalCharRatio: number;
  readableWordCount: number;
  uncertainBlockCount: number;
} {
  const fullText = [
    page.lessonTitle,
    page.mainSummary,
    ...page.blocks.map((b) => b.text),
  ]
    .filter(Boolean)
    .join('\n')
    .trim();

  const uncertainBlockCount = page.blocks.filter(
    (b) => b.needsReview || b.kind === 'uncertain'
  ).length;

  if (!fullText) {
    return {
      vietnameseQualityScore: 0,
      vietnameseDiacriticRatio: 0,
      abnormalCharRatio: 1,
      readableWordCount: 0,
      uncertainBlockCount,
    };
  }

  const chars = Array.from(fullText.replace(/\s+/g, ''));
  let abnormal = 0;
  let letters = 0;
  let viDiacritics = 0;

  for (const ch of chars) {
    if (!STANDARD_VI_CHAR_REGEX.test(ch)) abnormal++;
    if (/\p{L}/u.test(ch)) letters++;
    if (VIETNAMESE_DIACRITIC_CHAR_REGEX.test(ch)) viDiacritics++;
  }

  const abnormalCharRatio =
    chars.length > 0 ? Math.round((abnormal / chars.length) * 1000) / 1000 : 1;
  const vietnameseDiacriticRatio =
    letters > 0 ? Math.round((viDiacritics / letters) * 1000) / 1000 : 0;

  const words = fullText
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((w) => w.length >= 1 && /^[\p{L}\p{N}-]+$/u.test(w));
  const readableWordCount = words.length;

  let score = 0;
  // Cleanliness (up to 35 pts)
  score += Math.max(0, Math.round((1 - abnormalCharRatio * 5) * 35));
  // Vietnamese diacritic presence (natural Vietnamese text typically 15%-40% accented letters; up to 30 pts)
  if (vietnameseDiacriticRatio >= 0.08) score += 30;
  else if (vietnameseDiacriticRatio >= 0.03) score += 18;
  // Word & block structure (up to 35 pts)
  if (readableWordCount >= 20) score += 20;
  else if (readableWordCount >= 8) score += 10;
  if (page.blocks.length >= 2) score += 15;
  else if (page.blocks.length === 1) score += 8;

  // Small penalty for uncertain blocks, capped so honest marking doesn't over-penalize
  const uncertainPenalty = Math.min(15, uncertainBlockCount * 3);

  return {
    vietnameseQualityScore: Math.max(0, Math.min(100, score - uncertainPenalty)),
    vietnameseDiacriticRatio,
    abnormalCharRatio,
    readableWordCount,
    uncertainBlockCount,
  };
}
