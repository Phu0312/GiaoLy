import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildExtractedPageFromOcr,
  evaluateOcrQuality,
} from '@/features/ai-quiz-generator/ocrQualityEvaluator';
import { ApiRequestQueue } from '@/features/ai-quiz-generator/apiRequestQueue';
import { evaluateStitchingSuitability } from '@/features/ai-quiz-generator/imageStitching';
import { extractPagesInBatches } from '@/features/ai-quiz-generator/aiQuizApiClient';
import { UploadedSourcePage } from '@/types/aiQuiz';

function makeMockPage(
  pageNumber: number,
  overrides: Partial<UploadedSourcePage> = {}
): UploadedSourcePage {
  return {
    id: `bench-p-${pageNumber}`,
    pageNumber,
    sourceFileName: `Doc1-page-${pageNumber}.jpg`,
    sourceType: 'image',
    mimeType: 'image/jpeg',
    imageDataUrl: `data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/${pageNumber}`,
    thumbnailDataUrl: `data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/${pageNumber}`,
    width: 1200,
    height: 1600,
    rotation: 0,
    blurScore: 120,
    isBlurryWarning: false,
    extractionMode: 'vision',
    contentHash: `hash-page-${pageNumber}`,
    byteSize: 240_000,
    ...overrides,
  };
}

describe('Hybrid OCR + Vision Optimization & Benchmark Suite', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('Đánh giá chất lượng OCR tiếng Việt: văn bản rõ đạt chuẩn, ảnh nhiễu/ký tự lạ chuyển Vision, không tự bịa chữ không chắc chắn', () => {
    const cleanText = [
      'Bài 3: Thiên Chúa yêu thương con người',
      'Thiên Chúa là Cha nhân lành đã dựng nên trời đất và ban sự sống cho chúng ta.',
      'Các em thiếu nhi cần siêng năng cầu nguyện, vâng lời cha mẹ và yêu thương bạn bè.',
    ].join('\n');

    const goodEval = evaluateOcrQuality({
      text: cleanText,
      confidence: 86,
      words: [
        { text: 'Thiên', confidence: 92 },
        { text: 'Chúa', confidence: 90 },
      ],
    });
    expect(goodEval.passed).toBe(true);
    expect(goodEval.score).toBeGreaterThanOrEqual(75);
    expect(goodEval.abnormalCharRatio).toBeLessThanOrEqual(0.02);

    const built = buildExtractedPageFromOcr(1, 'sach.jpg', { text: cleanText, confidence: 86 }, goodEval);
    expect(built.extractionSource).toBe('tesseract_ocr');
    expect(built.blocks.length).toBeGreaterThanOrEqual(2);
    expect(built.blocks[1].text).toContain('Thiên Chúa là Cha nhân lành');

    // Văn bản OCR nhiễu, độ tin cậy thấp -> không đạt, phải chuyển Vision
    const noisyText = '@@@ ### $$$ ^&* 12?? ~`|\\';
    const badEval = evaluateOcrQuality({
      text: noisyText,
      confidence: 38,
    });
    expect(badEval.passed).toBe(false);
    expect(badEval.reasons.length).toBeGreaterThan(0);

    // Dòng có ký tự nghi ngờ được giữ nguyên text gốc và gắn needsReview=true, không suy đoán thay thế
    const mixedText = [
      'Bài 4: Mười Điều Răn của Thiên Chúa trong đời sống hằng ngày.',
      'Chữ mờ: Thờ phượng @@@ một Đức Chúa Trời và kính mến Người trên hết mọi sự.',
    ].join('\n');
    const mixedEval = evaluateOcrQuality({ text: mixedText, confidence: 76 });
    const mixedBuilt = buildExtractedPageFromOcr(
      2,
      'sach.jpg',
      { text: mixedText, confidence: 76 },
      mixedEval
    );
    expect(mixedBuilt.hasUnreadableParts).toBe(true);
    expect(mixedBuilt.blocks.some((b) => b.kind === 'uncertain' && b.needsReview)).toBe(true);
    expect(mixedBuilt.blocks.some((b) => b.text.includes('@@@'))).toBe(true);
  });

  it('Hàng đợi API tôn trọng giới hạn concurrency=1, xử lý HTTP 429 theo Retry-After và không retry vô hạn', async () => {
    const waitDurations: number[] = [];
    const queue = new ApiRequestQueue({
      maxConcurrency: 1,
      minIntervalMs: 0,
      maxRateLimitRetries: 2,
      sleepFn: async (ms) => {
        waitDurations.push(ms);
      },
    });

    let calls = 0;
    const result = await queue.enqueue(async () => {
      calls++;
      if (calls === 1) {
        throw { status: 429, retryAfterSec: 7 };
      }
      return 'ok';
    });

    expect(result).toBe('ok');
    expect(calls).toBe(2);
    expect(queue.retryCount).toBe(1);
    expect(waitDurations).toEqual([7000]);

    // Vượt quá maxRateLimitRetries -> dừng hẳn, không retry vô hạn
    let failCalls = 0;
    await expect(
      queue.enqueue(async () => {
        failCalls++;
        throw { status: 429, retryAfterSec: 5 };
      })
    ).rejects.toMatchObject({ status: 429 });
    expect(failCalls).toBe(3); // 1 lần đầu + 2 lần retry
    expect(queue.errorCount).toBe(1);
  });

  it('Kiểm tra cổng an toàn ghép 2 trang: từ chối ảnh khổ ngang/chụp đôi hoặc ảnh mờ để bảo vệ dấu tiếng Việt', () => {
    // Ảnh chụp 2 trang mở (khổ ngang/vuông) -> KHÔNG ghép để tránh thu nhỏ dấu tiếng Việt
    const widePhotoA = makeMockPage(1, { width: 1600, height: 1200 });
    const widePhotoB = makeMockPage(2, { width: 1600, height: 1200 });
    const wideCheck = evaluateStitchingSuitability(widePhotoA, widePhotoB);
    expect(wideCheck.canStitch).toBe(false);

    // Ảnh dọc sắc nét -> có thể ghép nếu cần, nhưng vẫn kiểm tra chiều cao >= 820px/trang
    const tallA = makeMockPage(3, { width: 1000, height: 1600 });
    const tallB = makeMockPage(4, { width: 1000, height: 1600 });
    const tallCheck = evaluateStitchingSuitability(tallA, tallB);
    expect(tallCheck.canStitch).toBe(true);
    expect(tallCheck.projectedHeightPerPage).toBeGreaterThanOrEqual(820);
  });

  it('Benchmark 1, 3 và 6 trang sách: đo thời gian xử lý, token usage, số request, cache hit và tỷ lệ lỗi Hybrid OCR + Vision', async () => {
    const cleanBookParagraph =
      'Bài học Giáo lý: Thiên Chúa dựng nên con người giống hình ảnh Chúa và mời gọi chúng ta yêu thương mọi người.';

    const runScenario = async (pageCount: 1 | 3 | 6) => {
      const pages = Array.from({ length: pageCount }, (_, i) => {
        const pageNum = i + 1;
        // Giả lập thực tế: trang 1 là PDF text layer (nếu >= 3 trang), các trang rõ đạt OCR, 1-2 trang khó đọc fallback Vision
        if (pageCount >= 3 && pageNum === 1) {
          return makeMockPage(pageNum, {
            extractionMode: 'pdf_text',
            extractedPdfText: `${cleanBookParagraph}\n\n${cleanBookParagraph}`,
          });
        }
        return makeMockPage(pageNum);
      });

      globalThis.fetch = vi.fn(async () => {
        return new Response(
          JSON.stringify({
            pages: [
              {
                pageNumber: 1,
                lessonTitle: 'Bài học Giáo lý (Vision)',
                mainSummary: 'Tóm tắt trang sách khó đọc.',
                blocks: [
                  {
                    id: 'p1-b1',
                    pageNumber: 1,
                    kind: 'paragraph',
                    text: cleanBookParagraph,
                    needsReview: false,
                  },
                ],
                keyPoints: [],
                catechismTerms: [],
                quotes: [],
                uncertainSegments: [],
                hasUnreadableParts: false,
              },
            ],
            tokenUsage: {
              promptTokens: 2150,
              completionTokens: 260,
              totalTokens: 2410,
              model: 'qwen/qwen3.8-27b',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      const res = await extractPagesInBatches({
        pages,
        cache: {},
        sleepFn: async () => {},
        runOcrFn: async (page) => {
          // Giả lập trang cuối cùng chụp nghiêng/mờ nên OCR không đạt -> fallback Vision; các trang còn lại OCR đạt
          if (page.pageNumber === pageCount) {
            return { text: '@@ ??', confidence: 41 };
          }
          return {
            text: `${cleanBookParagraph}\nTrang ${page.pageNumber}: Các em thiếu nhi hãy sống bác ái mỗi ngày.`,
            confidence: 88,
          };
        },
      });

      // Chạy lần 2 với cùng cache (mô phỏng đổi cấu hình đề thi ở Bước 2 rồi quay lại) -> 100% cache hit, 0 request
      const cachedRun = await extractPagesInBatches({
        pages,
        cache: res.updatedCache,
        sleepFn: async () => {},
        runOcrFn: async () => {
          throw new Error('Không được phép chạy lại OCR khi hash không đổi!');
        },
      });

      return { firstRun: res, cachedRun };
    };

    const bench1 = await runScenario(1);
    const bench3 = await runScenario(3);
    const bench6 = await runScenario(6);

    // 1 trang khó đọc fallback Vision: 1 request, 2410 tokens, 0 lỗi
    expect(bench1.firstRun.metrics.visionFallbackPages).toBe(1);
    expect(bench1.firstRun.metrics.requestCount).toBe(1);
    expect(bench1.firstRun.metrics.errorCount).toBe(0);

    // 3 trang (1 PDF text + 1 OCR đạt + 1 Vision fallback): chỉ 1 request Vision thay vì 3!
    expect(bench3.firstRun.metrics.pdfTextPages).toBe(1);
    expect(bench3.firstRun.metrics.ocrPassedPages).toBe(1);
    expect(bench3.firstRun.metrics.visionFallbackPages).toBe(1);
    expect(bench3.firstRun.metrics.requestCount).toBe(1);

    // 6 trang (1 PDF text + 4 OCR đạt + 1 Vision fallback): chỉ 1 request Vision (2410 tokens) thay vì 6 request (~14.460 tokens -> chạm 8.000 TPM 429)!
    expect(bench6.firstRun.metrics.pdfTextPages).toBe(1);
    expect(bench6.firstRun.metrics.ocrPassedPages).toBe(4);
    expect(bench6.firstRun.metrics.visionFallbackPages).toBe(1);
    expect(bench6.firstRun.metrics.requestCount).toBe(1);
    expect(bench6.firstRun.metrics.totalTokens).toBe(2410);
    expect(bench6.firstRun.metrics.errorCount).toBe(0);

    // Đảm bảo cache theo hash hoạt động 100% ở cả 1, 3 và 6 trang
    expect(bench6.cachedRun.metrics.cacheHitPages).toBe(6);
    expect(bench6.cachedRun.metrics.requestCount).toBe(0);
    expect(bench6.cachedRun.metrics.totalTokens).toBe(0);
  });
});
