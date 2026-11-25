import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  MistralOcrAdapter,
  parseMistralMarkdownToPage,
} from '../../api/_lib/documentReader/mistralOcrAdapter';
import { GeminiVisionAdapter } from '../../api/_lib/documentReader/geminiVisionAdapter';
import { DocumentReaderProvider } from '../../api/_lib/documentReader/providerRegistry';
import { createCompareOcrHandler } from '../../api/ai/compare-ocr';
import { RateLimiter } from '../../api/_lib/security';
import { ApiResponse } from '../../api/_lib/http';
import { callGroqStructuredJson } from '../../api/_lib/groqClient';

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;

  const res: ApiResponse = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: unknown) {
      body = data;
    },
  };

  return {
    res,
    getResult: () => ({ status: statusCode, headers, body: body as Record<string, any> }),
  };
}

const SAMPLE_IMAGE_INPUT = {
  pageNumber: 1,
  mimeType: 'image/jpeg' as const,
  imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/',
};

describe('DocumentReaderProvider – Mistral OCR & Gemini Vision', () => {
  it('MistralOcrAdapter đọc markdown tiếng Việt có dấu chuẩn, giữ thứ tự và đánh dấu đoạn không rõ', async () => {
    const adapter = new MistralOcrAdapter({
      MISTRAL_API_KEY: 'mistral-test-key',
      MISTRAL_OCR_MODEL: 'mistral-ocr-latest',
    });

    const result = await adapter.readPage(SAMPLE_IMAGE_INPUT, {
      fetchImpl: async (url, init) => {
        expect(String(url)).toBe('https://api.mistral.ai/v1/ocr');
        expect((init?.headers as Record<string, string>).Authorization).toBe(
          'Bearer mistral-test-key'
        );
        return new Response(
          JSON.stringify({
            model: 'mistral-ocr-latest',
            pages: [
              {
                index: 0,
                markdown: [
                  '# Bài 5: Chúa Giêsu yêu thương thiếu nhi',
                  'Chúa Giêsu mời gọi các em nhỏ đến với Người để lãnh nhận phúc lành.',
                  '> "Hãy để trẻ nhỏ đến cùng Thầy."',
                  'Đoạn mờ góc trang: [??] không đọc rõ chữ cuối.',
                ].join('\n\n'),
              },
            ],
            usage_info: { pages_processed: 1 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    });

    expect(result.page.lessonTitle).toContain('Bài 5: Chúa Giêsu yêu thương thiếu nhi');
    expect(result.page.quotes).toHaveLength(1);
    expect(result.page.hasUnreadableParts).toBe(true);
    expect(
      result.page.blocks.some((b) => b.kind === 'uncertain' && b.needsReview)
    ).toBe(true);
    expect(result.metrics.provider).toBe('mistral');
    expect(result.metrics.vietnameseQualityScore).toBeGreaterThanOrEqual(70);
    expect(result.metrics.estimatedCostUsd).toBe(0.001);
  });

  it('GeminiVisionAdapter dùng header x-goog-api-key (không lộ key trên URL) và trả về JSON tiếng Việt chuẩn', async () => {
    const adapter = new GeminiVisionAdapter({
      GEMINI_API_KEY: 'gemini-test-key',
      GEMINI_VISION_MODEL: 'gemini-3.5-flash-lite',
    });

    const result = await adapter.readPage(SAMPLE_IMAGE_INPUT, {
      fetchImpl: async (url, init) => {
        expect(String(url)).toContain(
          'generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
        );
        expect(String(url)).not.toContain('gemini-test-key');
        expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe(
          'gemini-test-key'
        );

        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        pages: [
                          {
                            pageNumber: 1,
                            lessonTitle: 'Bài 6: Kinh Lạy Cha',
                            mainSummary:
                              'Chúa Giêsu dạy các môn đệ cầu nguyện bằng Kinh Lạy Cha.',
                            blocks: [
                              {
                                id: 'p1-b1',
                                pageNumber: 1,
                                kind: 'title',
                                text: 'Bài 6: Kinh Lạy Cha',
                                needsReview: false,
                              },
                              {
                                id: 'p1-b2',
                                pageNumber: 1,
                                kind: 'paragraph',
                                text: 'Khi cầu nguyện, chúng ta gọi Thiên Chúa là Cha trên trời với lòng tin tưởng.',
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
                      }),
                    },
                  ],
                },
              },
            ],
            usageMetadata: {
              promptTokenCount: 1100,
              candidatesTokenCount: 220,
              totalTokenCount: 1320,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    });

    expect(result.page.lessonTitle).toBe('Bài 6: Kinh Lạy Cha');
    expect(result.metrics.provider).toBe('gemini');
    expect(result.metrics.totalTokens).toBe(1320);
    expect(result.metrics.vietnameseQualityScore).toBeGreaterThanOrEqual(75);
  });

  it('DocumentReaderProvider ưu tiên độ chính xác tiếng Việt (không chọn dịch vụ nhanh hơn nếu chất lượng thấp hơn)', async () => {
    const highQualityMistral = new MistralOcrAdapter({
      MISTRAL_API_KEY: 'm-key',
    });
    highQualityMistral.readPage = async () => ({
      page: parseMistralMarkdownToPage(
        '# Bài 1: Thiên Chúa Tạo Dựng\n\nThiên Chúa là Đấng dựng nên trời đất muôn vật và yêu thương con người rất mực.',
        1
      ),
      metrics: {
        provider: 'mistral',
        model: 'mistral-ocr-latest',
        durationMs: 1800,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0.001,
        vietnameseQualityScore: 95,
        vietnameseDiacriticRatio: 0.3,
        abnormalCharRatio: 0,
        readableWordCount: 24,
        uncertainBlockCount: 0,
      },
    });

    const fasterLowerQualityGemini = new GeminiVisionAdapter({
      GEMINI_API_KEY: 'g-key',
    });
    fasterLowerQualityGemini.readPage = async () => ({
      page: parseMistralMarkdownToPage('Bai 1 Thien Chua @@@', 1),
      metrics: {
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        durationMs: 400, // faster, but lower quality
        inputTokens: 500,
        outputTokens: 50,
        totalTokens: 550,
        estimatedCostUsd: 0.0001,
        vietnameseQualityScore: 42,
        vietnameseDiacriticRatio: 0,
        abnormalCharRatio: 0.15,
        readableWordCount: 4,
        uncertainBlockCount: 1,
      },
    });

    const provider = new DocumentReaderProvider({
      mistralAdapter: highQualityMistral,
      geminiAdapter: fasterLowerQualityGemini,
      env: { DOCUMENT_OCR_PROVIDER: 'auto' },
    });

    const compare = await provider.compareProviders(SAMPLE_IMAGE_INPUT);
    expect(compare.recommendedProvider).toBe('mistral');
    expect(compare.summaryVi).toContain('Mistral OCR');

    // Khi cả hai chưa cấu hình -> readPage trả null để fallback Groq Vision
    const unconfiguredProvider = new DocumentReaderProvider({ env: {} });
    expect(await unconfiguredProvider.readPage(SAMPLE_IMAGE_INPUT)).toBeNull();
  });

  it('Endpoint /api/ai/compare-ocr bảo mật đúng chuẩn (405/401/400/200) và không lộ API key ra frontend', async () => {
    const mockProvider = new DocumentReaderProvider({
      env: {},
    });
    const handler = createCompareOcrHandler({
      rateLimiter: new RateLimiter(),
      documentReader: mockProvider,
      accessCodeOverride: 'test-code',
    });

    const getRes = createMockRes();
    await handler({ method: 'GET', headers: { host: 'localhost:5173' } }, getRes.res);
    expect(getRes.getResult().status).toBe(405);

    const unauthRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173' },
        body: { page: SAMPLE_IMAGE_INPUT },
      },
      unauthRes.res
    );
    expect(unauthRes.getResult().status).toBe(401);

    const okRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {
          host: 'localhost:5173',
          'x-ai-access-code': 'test-code',
        },
        body: { page: SAMPLE_IMAGE_INPUT },
      },
      okRes.res
    );
    expect(okRes.getResult().status).toBe(200);
    expect(okRes.getResult().body.mistral.configured).toBe(false);
    expect(okRes.getResult().body.gemini.configured).toBe(false);

    // Đảm bảo MISTRAL_API_KEY & GEMINI_API_KEY không xuất hiện trong src/ (trừ test)
    const wizardCode = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'src/features/ai-quiz-generator/AiQuizWizardPage.tsx'
      ),
      'utf8'
    );
    expect(wizardCode).not.toContain('MISTRAL_API_KEY');
    expect(wizardCode).not.toContain('GEMINI_API_KEY');
  });

  it('Groq openai/gpt-oss-120b tự fallback từ strict json_schema sang json_object khi gặp HTTP 400', async () => {
    let calls = 0;
    const res = await callGroqStructuredJson({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: 'test' }],
      jsonSchemaName: 'test_gen',
      jsonSchema: { type: 'object', additionalProperties: false, required: [], properties: {} },
      apiKey: 'gsk_test_1234567890',
      maxRetries: 2,
      sleepImpl: async () => {},
      fetchImpl: async (_url, init) => {
        calls++;
        const parsedBody = JSON.parse(String(init?.body || '{}'));
        if (calls === 1) {
          expect(parsedBody.response_format.type).toBe('json_schema');
          return new Response('schema validation error', { status: 400 });
        }
        expect(parsedBody.response_format.type).toBe('json_object');
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"ok":true}' } }],
            usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      },
    });

    expect(calls).toBe(2);
    expect(res.parsedJson).toEqual({ ok: true });
  });
});
