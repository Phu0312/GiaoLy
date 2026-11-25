import {
  ExtractedContentBlock,
  ExtractedPageResult,
  OcrQualitySummary,
} from '@/types/aiQuiz';

export interface OcrWordInfo {
  text: string;
  confidence: number;
}

export interface RawOcrInput {
  text: string;
  confidence: number;
  words?: OcrWordInfo[];
}

export interface OcrEvaluationResult extends OcrQualitySummary {
  readableWords: number;
  uncertainLines: string[];
}

const STANDARD_VI_CHAR_REGEX = /^[\p{L}\p{N}.,;:!?()[\]"'“”‘’\-–—/+*%°]$/u;
const VIETNAMESE_DIACRITIC_REGEX =
  /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

export function computeAbnormalCharRatio(text: string): number {
  const nonWhitespace = Array.from(text.replace(/\s+/g, ''));
  if (nonWhitespace.length === 0) return 1;

  let abnormal = 0;
  for (const ch of nonWhitespace) {
    if (!STANDARD_VI_CHAR_REGEX.test(ch)) {
      abnormal++;
    }
  }
  return Math.round((abnormal / nonWhitespace.length) * 1000) / 1000;
}

export function evaluateOcrQuality(input: RawOcrInput): OcrEvaluationResult {
  const text = (input.text || '').trim();
  const confidence = Math.max(0, Math.min(100, Number(input.confidence) || 0));
  const reasons: string[] = [];

  if (!text) {
    return {
      passed: false,
      score: 0,
      confidence,
      abnormalCharRatio: 1,
      structureScore: 0,
      readableWords: 0,
      uncertainLines: [],
      reasons: ['Không nhận dạng được văn bản nào từ ảnh.'],
    };
  }

  const abnormalCharRatio = computeAbnormalCharRatio(text);
  const lines = text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const tokens = text
    .split(/\s+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);

  const readableTokens = tokens.filter(
    (t) => t.length >= 1 && /^[\p{L}\p{N}-]+$/u.test(t)
  );
  const readableWords = readableTokens.length;

  const avgWordLen =
    readableTokens.length > 0
      ? readableTokens.reduce((acc, t) => acc + t.length, 0) /
        readableTokens.length
      : 0;

  const hasVietnameseDiacritics = VIETNAMESE_DIACRITIC_REGEX.test(text);

  let structureScore = 0;
  if (readableWords >= 12) structureScore += 35;
  else if (readableWords >= 6) structureScore += 15;

  if (lines.length >= 2) structureScore += 20;
  if (avgWordLen >= 2.2 && avgWordLen <= 10.5) structureScore += 25;
  if (hasVietnameseDiacritics) structureScore += 20;
  structureScore = Math.min(100, structureScore);

  const cleanRatioScore = Math.max(0, (1 - abnormalCharRatio * 4) * 100);
  const score = Math.round(
    confidence * 0.45 + cleanRatioScore * 0.25 + structureScore * 0.3
  );

  if (confidence < 68) {
    reasons.push(`Độ tin cậy OCR thấp (${Math.round(confidence)}% < 68%).`);
  }
  if (abnormalCharRatio > 0.08) {
    reasons.push(
      `Tỷ lệ ký tự bất thường cao (${Math.round(abnormalCharRatio * 100)}%).`
    );
  }
  if (readableWords < 12) {
    reasons.push(`Quá ít từ rõ nghĩa (${readableWords} từ).`);
  }
  if (structureScore < 55) {
    reasons.push('Cấu trúc câu/đoạn văn tiếng Việt chưa rõ ràng.');
  }

  const uncertainLines: string[] = [];
  for (const line of lines) {
    const lineAbn = computeAbnormalCharRatio(line);
    const hasGarbageCluster = /[~`|\\@#$^&_]{2,}|\uFFFD/.test(line);
    if (lineAbn > 0.04 || hasGarbageCluster || line.length < 3) {
      uncertainLines.push(line);
    }
  }

  if (input.words && input.words.length > 0) {
    const lowConfWords = input.words
      .filter((w) => w.confidence < 55 && w.text.trim().length > 1)
      .map((w) => w.text.trim());
    if (lowConfWords.length > 0) {
      const sample = Array.from(new Set(lowConfWords)).slice(0, 5).join(', ');
      uncertainLines.push(`Từ có độ tin cậy thấp: ${sample}`);
    }
  }

  const passed =
    confidence >= 68 &&
    abnormalCharRatio <= 0.08 &&
    structureScore >= 55 &&
    readableWords >= 12;

  return {
    passed,
    score,
    confidence: Math.round(confidence * 10) / 10,
    abnormalCharRatio,
    structureScore,
    readableWords,
    uncertainLines: Array.from(new Set(uncertainLines)).slice(0, 12),
    reasons,
  };
}

/**
 * Converts local Tesseract OCR text into structured ExtractedPageResult.
 * Strictly preserves exact OCR text and marks uncertain segments for review —
 * NEVER speculates or replaces unclear text with AI-invented knowledge.
 */
export function buildExtractedPageFromOcr(
  pageNumber: number,
  sourceFileName: string,
  raw: RawOcrInput,
  evaluation: OcrEvaluationResult
): ExtractedPageResult {
  const paragraphs = raw.text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').trim())
    .filter(Boolean);

  const chunks =
    paragraphs.length >= 2
      ? paragraphs
      : raw.text
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean);

  const lessonTitle =
    chunks[0]?.slice(0, 120) || `Trang ${pageNumber} (${sourceFileName})`;

  const uncertainSet = new Set(evaluation.uncertainLines);

  const blocks: ExtractedContentBlock[] = chunks
    .slice(0, 60)
    .map((text, idx) => {
      const isUncertain =
        uncertainSet.has(text) || computeAbnormalCharRatio(text) > 0.1;
      return {
        id: `p${pageNumber}-b${idx + 1}`,
        pageNumber,
        kind: isUncertain
          ? 'uncertain'
          : idx === 0 && text.length < 120
            ? 'title'
            : 'paragraph',
        text: text.slice(0, 3800),
        needsReview: isUncertain,
      };
    });

  return {
    pageNumber,
    lessonTitle,
    mainSummary: chunks.slice(0, 2).join(' ').slice(0, 500),
    blocks,
    keyPoints: [],
    catechismTerms: [],
    quotes: [],
    uncertainSegments: evaluation.uncertainLines,
    hasUnreadableParts: evaluation.uncertainLines.length > 0,
    extractionSource: 'tesseract_ocr',
    ocrQuality: {
      score: evaluation.score,
      confidence: evaluation.confidence,
      abnormalCharRatio: evaluation.abnormalCharRatio,
      structureScore: evaluation.structureScore,
      passed: evaluation.passed,
      reasons: evaluation.reasons,
    },
  };
}
