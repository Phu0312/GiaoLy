import dns from 'node:dns';
import { GroqApiError } from '../groqClient.js';
import { sanitizeLogMessage } from '../security.js';
import {
  computeVietnamesePageQuality,
  DocumentAdapterCallOptions,
  DocumentPageImageInput,
  DocumentReaderAdapter,
  DocumentReadResult,
  ExtractedPage,
} from './types.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in restricted runtimes
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const UNCLEAR_SEGMENT_REGEX = /\[?\?{2,}\]?|\[không rõ\]|[~`|\\@#$^&_]{2,}|\uFFFD/i;

export function parseMistralMarkdownToPage(
  markdown: string,
  pageNumber: number
): ExtractedPage {
  const rawLines = markdown
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const blocks: ExtractedPage['blocks'] = [];
  const keyPoints: string[] = [];
  const quotes: string[] = [];
  const uncertainSegments: string[] = [];
  let lessonTitle = '';

  for (const rawChunk of rawLines) {
    if (blocks.length >= 60) break;

    const cleanHeading = rawChunk.match(/^#{1,4}\s+(.+)$/);
    if (cleanHeading) {
      const text = cleanHeading[1].trim().slice(0, 4000);
      if (!lessonTitle) lessonTitle = text.slice(0, 200);
      blocks.push({
        id: `p${pageNumber}-b${blocks.length + 1}`,
        pageNumber,
        kind: 'title',
        text,
        needsReview: false,
      });
      continue;
    }

    if (/^>\s*/.test(rawChunk)) {
      const text = rawChunk.replace(/^>\s*/gm, '').trim().slice(0, 4000);
      if (text) {
        quotes.push(text.slice(0, 400));
        blocks.push({
          id: `p${pageNumber}-b${blocks.length + 1}`,
          pageNumber,
          kind: 'quote',
          text,
          needsReview: UNCLEAR_SEGMENT_REGEX.test(text),
        });
      }
      continue;
    }

    if (/^[-*•]\s+/.test(rawChunk)) {
      const text = rawChunk.replace(/^[-*•]\s+/gm, '').trim().slice(0, 4000);
      const isUncertain = UNCLEAR_SEGMENT_REGEX.test(text);
      if (isUncertain) uncertainSegments.push(text.slice(0, 400));
      else if (keyPoints.length < 25) keyPoints.push(text.slice(0, 400));
      blocks.push({
        id: `p${pageNumber}-b${blocks.length + 1}`,
        pageNumber,
        kind: isUncertain ? 'uncertain' : 'key_point',
        text,
        needsReview: isUncertain,
      });
      continue;
    }

    const text = rawChunk.replace(/\n+/g, ' ').trim().slice(0, 4000);
    if (!text) continue;
    const isUncertain = UNCLEAR_SEGMENT_REGEX.test(text);
    if (isUncertain && uncertainSegments.length < 20) {
      uncertainSegments.push(text.slice(0, 400));
    }
    blocks.push({
      id: `p${pageNumber}-b${blocks.length + 1}`,
      pageNumber,
      kind: isUncertain ? 'uncertain' : 'paragraph',
      text,
      needsReview: isUncertain,
    });
  }

  const mainSummary = blocks
    .filter((b) => b.kind !== 'title')
    .slice(0, 2)
    .map((b) => b.text)
    .join(' ')
    .slice(0, 1500);

  return {
    pageNumber,
    lessonTitle:
      lessonTitle ||
      blocks[0]?.text.slice(0, 120) ||
      `Trang ${pageNumber}`,
    mainSummary,
    blocks,
    keyPoints: keyPoints.slice(0, 25),
    catechismTerms: [],
    quotes: quotes.slice(0, 20),
    uncertainSegments: uncertainSegments.slice(0, 20),
    hasUnreadableParts: uncertainSegments.length > 0,
  };
}

export class MistralOcrAdapter implements DocumentReaderAdapter {
  readonly id = 'mistral' as const;

  constructor(private readonly env: NodeJS.ProcessEnv = process.env) {}

  getModelName(): string {
    return (this.env.MISTRAL_OCR_MODEL || 'mistral-ocr-latest').trim();
  }

  isConfigured(): boolean {
    return Boolean((this.env.MISTRAL_API_KEY || '').trim());
  }

  async readPage(
    input: DocumentPageImageInput,
    options: DocumentAdapterCallOptions = {}
  ): Promise<DocumentReadResult> {
    const apiKey = (options.apiKey ?? this.env.MISTRAL_API_KEY ?? '').trim();
    const model = (options.model ?? this.getModelName()).trim();
    const timeoutMs =
      options.timeoutMs ??
      (Number(this.env.OCR_TIMEOUT_MS) || 45_000);
    const maxRetries = options.maxRetries ?? 1;
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;
    const sleepImpl = options.sleepImpl ?? defaultSleep;

    if (!apiKey) {
      throw new GroqApiError(
        503,
        'MISTRAL_NOT_CONFIGURED',
        'Chưa cấu hình MISTRAL_API_KEY trên máy chủ.'
      );
    }

    const startedAt = Date.now();

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetchImpl('https://api.mistral.ai/v1/ocr', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            document: {
              type: 'image_url',
              image_url: input.imageDataUrl,
            },
          }),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!res.ok) {
          const errRaw = sanitizeLogMessage(await res.text().catch(() => ''));
          const retryAfterHeader = res.headers?.get?.('retry-after');
          const retryAfterSec = retryAfterHeader
            ? Math.min(Math.max(1, Number(retryAfterHeader) || 3), 30)
            : 4;

          if (res.status === 401 || res.status === 403) {
            throw new GroqApiError(
              502,
              'MISTRAL_AUTH_FAILED',
              'Xác thực Mistral OCR thất bại. Vui lòng kiểm tra MISTRAL_API_KEY.'
            );
          }
          if (res.status === 429) {
            if (attempt < maxRetries) {
              await sleepImpl(Math.min(retryAfterSec * 1000, 8000));
              continue;
            }
            throw new GroqApiError(
              429,
              'MISTRAL_RATE_LIMITED',
              'Mistral OCR đang chạm ngưỡng lượt gọi. Vui lòng thử lại sau vài giây.',
              retryAfterSec
            );
          }
          if (res.status >= 500 && attempt < maxRetries) {
            await sleepImpl(800 * (attempt + 1));
            continue;
          }
          throw new GroqApiError(
            502,
            'MISTRAL_ERROR',
            `Mistral OCR không đọc được trang ${input.pageNumber} (${errRaw || res.status}).`
          );
        }

        const data = (await res.json()) as {
          model?: string;
          pages?: Array<{ index?: number; markdown?: string }>;
          usage_info?: { pages_processed?: number };
        };

        const markdown = (data.pages || [])
          .map((p) => p.markdown || '')
          .join('\n\n')
          .trim();

        const page = parseMistralMarkdownToPage(markdown, input.pageNumber);
        const quality = computeVietnamesePageQuality(page);
        const pagesProcessed = Number(data.usage_info?.pages_processed ?? 1);

        return {
          page,
          metrics: {
            provider: 'mistral',
            model: data.model || model,
            durationMs: Date.now() - startedAt,
            inputTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
            // Mistral OCR pricing ~$0.001 per page ($1 / 1,000 pages)
            estimatedCostUsd: Math.round(pagesProcessed * 0.001 * 100000) / 100000,
            ...quality,
          },
        };
      } catch (err) {
        clearTimeout(timer);
        if (err instanceof GroqApiError) {
          if (err.status < 500 && err.status !== 429) throw err;
          if (attempt >= maxRetries) throw err;
          continue;
        }
        const isAbort =
          err instanceof Error &&
          (err.name === 'AbortError' || /abort|timeout/i.test(err.message));
        if (attempt < maxRetries) {
          await sleepImpl(600);
          continue;
        }
        throw new GroqApiError(
          isAbort ? 504 : 502,
          isAbort ? 'MISTRAL_TIMEOUT' : 'MISTRAL_NETWORK_ERROR',
          isAbort
            ? `Mistral OCR quá thời gian chờ ở trang ${input.pageNumber}.`
            : 'Không thể kết nối đến máy chủ Mistral OCR.'
        );
      }
    }

    throw new GroqApiError(
      502,
      'MISTRAL_FAILED',
      'Không thể đọc tài liệu qua Mistral OCR.'
    );
  }
}
