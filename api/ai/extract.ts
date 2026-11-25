import {
  ApiRequest,
  ApiResponse,
  parseJsonBody,
  sendJson,
  verifyRequestMethodAndOrigin,
} from '../_lib/http.js';
import {
  getHashedClientIdentity,
  RateLimiter,
  sanitizeLogMessage,
  sharedRateLimiter,
  verifyAccessGuard,
} from '../_lib/security.js';
import {
  EXTRACT_JSON_SCHEMA,
  extractRequestSchema,
  extractResponseSchema,
  normalizeExtractPayload,
} from '../_lib/schemas.js';
import {
  callGroqStructuredJson,
  CallGroqOptions,
  CallGroqResult,
  getGroqConfig,
  GroqApiError,
  GroqConfig,
} from '../_lib/groqClient.js';
import { buildExtractMessages } from '../_lib/prompts.js';
import { DocumentReaderProvider } from '../_lib/documentReader/providerRegistry.js';
import {
  computeVietnamesePageQuality,
  DocumentReadMetrics,
  ExtractedPage,
} from '../_lib/documentReader/types.js';

const MAX_EXTRACT_BODY_BYTES = 5_000_000;

export interface ExtractHandlerDeps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  documentReader?: DocumentReaderProvider;
  accessCodeOverride?: string;
}

export function createExtractHandler(deps: ExtractHandlerDeps = {}) {
  const rateLimiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;

  return async function extractHandler(
    req: ApiRequest,
    res: ApiResponse
  ): Promise<void> {
    if (!verifyRequestMethodAndOrigin(req, res)) return;

    const accessCheck = verifyAccessGuard(req, deps.accessCodeOverride);
    if (!accessCheck.ok) {
      sendJson(res, accessCheck.status ?? 401, {
        code: accessCheck.code,
        error: accessCheck.error,
      });
      return;
    }

    const identity = getHashedClientIdentity(req);
    const limitDecision = await rateLimiter.checkAndAcquire(identity);
    if (!limitDecision.allowed) {
      sendJson(
        res,
        429,
        {
          code: 'RATE_LIMIT_EXCEEDED',
          error:
            'Bạn đã gửi quá nhiều yêu cầu AI trong thời gian ngắn. Vui lòng đợi một lát rồi thử lại.',
          retryAfterSec: limitDecision.retryAfterSec,
        },
        {
          'Retry-After': String(limitDecision.retryAfterSec),
          'X-RateLimit-Limit': String(limitDecision.limit),
          'X-RateLimit-Remaining': '0',
        }
      );
      return;
    }

    try {
      const bodyResult = await parseJsonBody(req, MAX_EXTRACT_BODY_BYTES);
      if (!bodyResult.ok) {
        sendJson(res, bodyResult.status, {
          code: bodyResult.code,
          error: bodyResult.error,
        });
        return;
      }

      const parsedInput = extractRequestSchema.safeParse(bodyResult.data);
      if (!parsedInput.success) {
        const firstIssue =
          parsedInput.error.issues[0]?.message ||
          'Dữ liệu trang ảnh không hợp lệ.';
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error: firstIssue,
        });
        return;
      }

      const reader = deps.documentReader ?? new DocumentReaderProvider();
      const requestedProvider = parsedInput.data.provider ?? 'auto';
      const inputPages = parsedInput.data.pages;

      // Primary path: Dedicated Document AI OCR (Mistral OCR / Gemini Vision)
      if (requestedProvider !== 'auto' || reader.hasAnyConfiguredProvider()) {
        const pagesOut: ExtractedPage[] = [];
        const metricsOut: DocumentReadMetrics[] = [];
        let promptTokens = 0;
        let completionTokens = 0;
        let totalTokens = 0;

        for (const p of inputPages) {
          const readRes = await reader.readPage(p, requestedProvider);
          if (readRes) {
            pagesOut.push(readRes.page);
            metricsOut.push(readRes.metrics);
            promptTokens += readRes.metrics.inputTokens;
            completionTokens += readRes.metrics.outputTokens;
            totalTokens += readRes.metrics.totalTokens;
          }
        }

        if (pagesOut.length > 0) {
          const primaryMetric = metricsOut[0];
          sendJson(
            res,
            200,
            {
              pages: pagesOut,
              tokenUsage: {
                promptTokens,
                completionTokens,
                totalTokens,
                model: primaryMetric.model,
              },
              model: primaryMetric.model,
              provider: primaryMetric.provider,
              readMetrics: metricsOut,
            },
            {
              'X-RateLimit-Limit': String(limitDecision.limit),
              'X-RateLimit-Remaining': String(limitDecision.remaining),
            }
          );
          return;
        }
      }

      // Fallback path when neither MISTRAL_API_KEY nor GEMINI_API_KEY is configured: Groq Vision
      const config = getConfig();
      const startedAt = Date.now();
      const groqResult = await callGroq({
        model: config.visionModel,
        messages: buildExtractMessages(inputPages),
        jsonSchemaName: 'catechism_page_extraction',
        jsonSchema: EXTRACT_JSON_SCHEMA,
        temperature: 0.1,
        maxTokens: 2048,
        apiKey: config.apiKey,
        timeoutMs: config.timeoutMs,
        maxRetries: config.maxRetries,
      });

      const normalizedRaw = normalizeExtractPayload(
        groqResult.parsedJson,
        inputPages
      );
      const parsedOutput = extractResponseSchema.safeParse(normalizedRaw);
      if (!parsedOutput.success) {
        sendJson(res, 502, {
          code: 'AI_SCHEMA_INVALID',
          error:
            'Kết quả đọc tài liệu từ AI chưa đúng cấu trúc mong muốn. Vui lòng thử đọc lại trang này.',
        });
        return;
      }

      const normalizedPages = parsedOutput.data.pages.map((page, idx) => {
        const targetPageNum = inputPages[idx]?.pageNumber ?? page.pageNumber;
        return {
          ...page,
          pageNumber: targetPageNum,
          blocks: page.blocks.map((block, bIdx) => ({
            ...block,
            pageNumber: targetPageNum,
            id: block.id || `p${targetPageNum}-b${bIdx + 1}`,
          })),
        };
      });

      const durationMs = Date.now() - startedAt;
      const readMetrics: DocumentReadMetrics[] = normalizedPages.map((pg) => ({
        provider: 'groq',
        model: config.visionModel,
        durationMs: Math.round(durationMs / Math.max(1, normalizedPages.length)),
        inputTokens: groqResult.tokenUsage.promptTokens,
        outputTokens: groqResult.tokenUsage.completionTokens,
        totalTokens: groqResult.tokenUsage.totalTokens,
        estimatedCostUsd: 0,
        ...computeVietnamesePageQuality(pg),
      }));

      sendJson(
        res,
        200,
        {
          pages: normalizedPages,
          tokenUsage: groqResult.tokenUsage,
          model: config.visionModel,
          provider: 'groq',
          readMetrics,
        },
        {
          'X-RateLimit-Limit': String(limitDecision.limit),
          'X-RateLimit-Remaining': String(limitDecision.remaining),
        }
      );
    } catch (err) {
      if (err instanceof GroqApiError) {
        sendJson(
          res,
          err.status,
          {
            code: err.code,
            error: err.userMessageVi,
            retryAfterSec: err.retryAfterSec,
          },
          err.retryAfterSec
            ? { 'Retry-After': String(err.retryAfterSec) }
            : {}
        );
        return;
      }
      console.error(
        '[api/ai/extract] unexpected error:',
        sanitizeLogMessage(err instanceof Error ? err.message : 'unknown')
      );
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Có lỗi máy chủ khi đọc tài liệu. Dữ liệu của bạn vẫn an toàn.',
      });
    } finally {
      rateLimiter.release(identity);
    }
  };
}

export default createExtractHandler();
