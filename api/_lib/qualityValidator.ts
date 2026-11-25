import { z } from 'zod';
import {
  aiQuestionOutputSchema,
  extractedPageSchema,
} from './schemas.js';

export type AiQuestionOutput = z.infer<typeof aiQuestionOutputSchema>;
export type ExtractedPage = z.infer<typeof extractedPageSchema>;

export interface ProcessedAiQuestion extends AiQuestionOutput {
  reviewStatus: 'verified' | 'needs_review';
  evidenceVerified: boolean;
  qualityWarnings: string[];
}

const FORBIDDEN_OPTION_PATTERNS: RegExp[] = [
  /tất\s*cả\s*(các\s*)?(đáp\s*án|phương\s*án|câu|ý)\s*(trên\s*)?(đều\s*)?đúng/i,
  /^tất\s*cả\s*đều\s*đúng\.?$/i,
  /không\s*(có\s*)?(đáp\s*án|phương\s*án|câu)\s*nào\s*đúng/i,
  /^cả\s*[a-d]\s*(,|và|&)\s*[a-d]/i,
  /^(a|b|c|d)\s*(và|&)\s*(a|b|c|d)\s*(đều\s*)?đúng/i,
];

export function hasForbiddenOptionPattern(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return false;
  return FORBIDDEN_OPTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function normalizeComparisonText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function areOptionsDistinct(
  optionA: string,
  optionB: string,
  optionC: string,
  optionD: string
): boolean {
  const normalized = [optionA, optionB, optionC, optionD].map(
    normalizeComparisonText
  );
  if (normalized.some((o) => !o)) return false;
  return new Set(normalized).size === 4;
}

export function computeTokenSimilarity(a: string, b: string): number {
  const tokensA = new Set(
    normalizeComparisonText(a)
      .split(' ')
      .filter((t) => t.length > 1)
  );
  const tokensB = new Set(
    normalizeComparisonText(b)
      .split(' ')
      .filter((t) => t.length > 1)
  );
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface EvidenceCheckResult {
  evidenceVerified: boolean;
  matchedPage: number;
  matchedBlockId: string;
  matchedExcerpt: string;
  warning?: string;
}

export function verifyQuestionEvidence(
  question: AiQuestionOutput,
  extractedPages: ExtractedPage[]
): EvidenceCheckResult {
  const excerptNorm = normalizeComparisonText(question.sourceExcerpt);
  const targetPage = extractedPages.find(
    (p) => p.pageNumber === question.sourcePage
  );

  if (!targetPage || !excerptNorm || excerptNorm.length < 6) {
    return {
      evidenceVerified: false,
      matchedPage: targetPage?.pageNumber ?? 0,
      matchedBlockId: '',
      matchedExcerpt: question.sourceExcerpt,
      warning:
        'Chưa đối chiếu được trang nguồn hoặc đoạn trích cụ thể trong tài liệu.',
    };
  }

  const candidateBlocks = targetPage.blocks;
  const preferredBlock = candidateBlocks.find(
    (b) => b.id === question.sourceBlockId
  );

  const checkBlockMatch = (blockText: string): boolean => {
    const blockNorm = normalizeComparisonText(blockText);
    if (!blockNorm) return false;
    if (blockNorm.includes(excerptNorm) || excerptNorm.includes(blockNorm)) {
      return true;
    }
    const excerptTokens = excerptNorm.split(' ').filter((t) => t.length > 1);
    if (excerptTokens.length === 0) return false;
    const blockTokenSet = new Set(blockNorm.split(' '));
    const hits = excerptTokens.filter((t) => blockTokenSet.has(t)).length;
    return hits / excerptTokens.length >= 0.5;
  };

  if (preferredBlock && checkBlockMatch(preferredBlock.text)) {
    return {
      evidenceVerified: true,
      matchedPage: targetPage.pageNumber,
      matchedBlockId: preferredBlock.id,
      matchedExcerpt: question.sourceExcerpt,
    };
  }

  const fallbackMatchedBlock = candidateBlocks.find((b) =>
    checkBlockMatch(b.text)
  );
  if (fallbackMatchedBlock) {
    return {
      evidenceVerified: true,
      matchedPage: targetPage.pageNumber,
      matchedBlockId: fallbackMatchedBlock.id,
      matchedExcerpt: question.sourceExcerpt,
    };
  }

  const pageCombinedText = [
    targetPage.lessonTitle,
    targetPage.mainSummary,
    ...targetPage.keyPoints,
    ...targetPage.catechismTerms,
    ...targetPage.quotes,
    ...targetPage.blocks.map((b) => b.text),
  ].join(' ');

  if (checkBlockMatch(pageCombinedText)) {
    return {
      evidenceVerified: true,
      matchedPage: targetPage.pageNumber,
      matchedBlockId: candidateBlocks[0]?.id || question.sourceBlockId || '',
      matchedExcerpt: question.sourceExcerpt,
    };
  }

  return {
    evidenceVerified: false,
    matchedPage: targetPage.pageNumber,
    matchedBlockId: '',
    matchedExcerpt: question.sourceExcerpt,
    warning:
      'Đoạn trích dẫn chưa khớp hoàn toàn với văn bản đã đọc — giáo lý viên nên kiểm tra lại nguồn.',
  };
}

function optionReferencesAnotherLetter(options: string[]): boolean {
  return options.some((opt) =>
    /\b(đáp\s*án|phương\s*án|câu)\s*[a-d]\b/i.test(opt) ||
    /\bcả\s*[a-d]\b/i.test(opt)
  );
}

export function balanceAnswerPositions<
  T extends {
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctAnswer: 'A' | 'B' | 'C' | 'D';
  }
>(questions: T[]): T[] {
  const keys: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  return questions.map((q, index) => {
    const rawOptions = [q.optionA, q.optionB, q.optionC, q.optionD];
    if (optionReferencesAnotherLetter(rawOptions)) {
      return q;
    }

    const targetKey = keys[index % 4];
    if (q.correctAnswer === targetKey) {
      return q;
    }

    const currentIdx = keys.indexOf(q.correctAnswer);
    const targetIdx = keys.indexOf(targetKey);
    const rotated = [...rawOptions];
    const tmp = rotated[currentIdx];
    rotated[currentIdx] = rotated[targetIdx];
    rotated[targetIdx] = tmp;

    return {
      ...q,
      optionA: rotated[0],
      optionB: rotated[1],
      optionC: rotated[2],
      optionD: rotated[3],
      correctAnswer: targetKey,
    };
  });
}

const DIFFICULTY_RANK: Record<'Dễ' | 'Trung bình' | 'Khó', number> = {
  Dễ: 0,
  'Trung bình': 1,
  Khó: 2,
};

export function validateSingleAiQuestion(
  raw: AiQuestionOutput,
  extractedPages: ExtractedPage[]
): ProcessedAiQuestion {
  const warnings: string[] = [];

  if (!areOptionsDistinct(raw.optionA, raw.optionB, raw.optionC, raw.optionD)) {
    warnings.push('Có ít nhất hai đáp án bị trùng hoặc gần giống nhau.');
  }

  const forbidden = [raw.optionA, raw.optionB, raw.optionC, raw.optionD].some(
    hasForbiddenOptionPattern
  );
  if (forbidden) {
    warnings.push('Tránh sử dụng đáp án kiểu "Tất cả đều đúng" hoặc "Cả A và B".');
  }

  const evidence = verifyQuestionEvidence(raw, extractedPages);
  if (!evidence.evidenceVerified && evidence.warning) {
    warnings.push(evidence.warning);
  }

  return {
    ...raw,
    sourcePage: evidence.matchedPage,
    sourceBlockId: evidence.matchedBlockId,
    evidenceVerified: evidence.evidenceVerified,
    reviewStatus:
      evidence.evidenceVerified && warnings.length === 0
        ? 'verified'
        : 'needs_review',
    qualityWarnings: warnings,
  };
}

export function postProcessGeneratedQuestions(
  rawQuestions: AiQuestionOutput[],
  extractedPages: ExtractedPage[],
  difficultyOrder: 'easy_to_hard' | 'mixed',
  existingContents: string[] = []
): ProcessedAiQuestion[] {
  const seenContents = [...existingContents];
  const uniqueValidated: ProcessedAiQuestion[] = [];

  for (const item of rawQuestions) {
    const isDuplicate = seenContents.some(
      (existing) => computeTokenSimilarity(existing, item.content) >= 0.72
    );
    if (isDuplicate) continue;

    seenContents.push(item.content);
    uniqueValidated.push(validateSingleAiQuestion(item, extractedPages));
  }

  const ordered =
    difficultyOrder === 'easy_to_hard'
      ? [...uniqueValidated].sort(
          (a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]
        )
      : uniqueValidated;

  return balanceAnswerPositions(ordered);
}
