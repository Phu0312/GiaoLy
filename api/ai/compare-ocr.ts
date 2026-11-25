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
import { compareOcrRequestSchema } from '../_lib/schemas.js';
import { DocumentReaderProvider } from '../_lib/documentReader/providerRegistry.js';

const MAX_COMPARE_BODY_BYTES = 5_000_000;

export interface CompareOcrHandlerDeps {
  rateLimiter?: RateLimiter;
  documentReader?: DocumentReaderProvider;
  accessCodeOverride?: string;
}

export function createCompareOcrHandler(deps: CompareOcrHandlerDeps = {}) {
  const rateLimiter = deps.rateLimiter ?? sharedRateLimiter;

  return async function compareOcrHandler(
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
            'Bạn đã gửi quá nhiều yêu cầu so sánh OCR. Vui lòng đợi một lát rồi thử lại.',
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
      const bodyResult = await parseJsonBody(req, MAX_COMPARE_BODY_BYTES);
      if (!bodyResult.ok) {
        sendJson(res, bodyResult.status, {
          code: bodyResult.code,
          error: bodyResult.error,
        });
        return;
      }

      const parsedInput = compareOcrRequestSchema.safeParse(bodyResult.data);
      if (!parsedInput.success) {
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error:
            parsedInput.error.issues[0]?.message ||
            'Trang ảnh thử nghiệm không hợp lệ.',
        });
        return;
      }

      const reader = deps.documentReader ?? new DocumentReaderProvider();
      const comparison = await reader.compareProviders(parsedInput.data.page);

      sendJson(
        res,
        200,
        comparison,
        {
          'X-RateLimit-Limit': String(limitDecision.limit),
          'X-RateLimit-Remaining': String(limitDecision.remaining),
        }
      );
    } catch (err) {
      console.error(
        '[api/ai/compare-ocr] unexpected error:',
        sanitizeLogMessage(err instanceof Error ? err.message : 'unknown')
      );
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Có lỗi khi chạy so sánh Mistral OCR và Gemini Vision.',
      });
    } finally {
      rateLimiter.release(identity);
    }
  };
}

export default createCompareOcrHandler();
