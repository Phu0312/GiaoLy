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
  normalizeRegeneratePayload,
  REGENERATE_JSON_SCHEMA,
  regenerateRequestSchema,
  regenerateResponseSchema,
} from '../_lib/schemas.js';
import {
  callGroqStructuredJson,
  CallGroqOptions,
  CallGroqResult,
  getGroqConfig,
  GroqApiError,
  GroqConfig,
} from '../_lib/groqClient.js';
import { buildRegenerateMessages } from '../_lib/prompts.js';
import { validateSingleAiQuestion } from '../_lib/qualityValidator.js';

const MAX_REGENERATE_BODY_BYTES = 250_000;

export interface RegenerateHandlerDeps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  accessCodeOverride?: string;
}

export function createRegenerateHandler(deps: RegenerateHandlerDeps = {}) {
  const rateLimiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;

  return async function regenerateHandler(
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
            'Bạn đã gửi quá nhiều yêu cầu làm mới câu hỏi. Vui lòng đợi một lát rồi thử lại.',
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
      const bodyResult = await parseJsonBody(req, MAX_REGENERATE_BODY_BYTES);
      if (!bodyResult.ok) {
        sendJson(res, bodyResult.status, {
          code: bodyResult.code,
          error: bodyResult.error,
        });
        return;
      }

      const parsedInput = regenerateRequestSchema.safeParse(bodyResult.data);
      if (!parsedInput.success) {
        const firstIssue =
          parsedInput.error.issues[0]?.message ||
          'Dữ liệu yêu cầu tạo lại câu hỏi không hợp lệ.';
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error: firstIssue,
        });
        return;
      }

      const groqCfg = getConfig();
      const groqResult = await callGroq({
        model: groqCfg.textModel,
        messages: buildRegenerateMessages(parsedInput.data),
        jsonSchemaName: 'catechism_question_regeneration',
        jsonSchema: REGENERATE_JSON_SCHEMA,
        temperature: 0.3,
        maxTokens: 2048,
        apiKey: groqCfg.apiKey,
        timeoutMs: groqCfg.timeoutMs,
        maxRetries: groqCfg.maxRetries,
      });

      const parsedOutput = regenerateResponseSchema.safeParse(
        normalizeRegeneratePayload(groqResult.parsedJson)
      );
      if (!parsedOutput.success) {
        sendJson(res, 502, {
          code: 'AI_SCHEMA_INVALID',
          error: 'Câu hỏi tạo lại chưa đúng cấu trúc JSON hợp lệ. Vui lòng thử lại.',
        });
        return;
      }

      const validatedQuestion = validateSingleAiQuestion(
        parsedOutput.data.question,
        parsedInput.data.extractedPages
      );

      sendJson(
        res,
        200,
        {
          question: validatedQuestion,
          tokenUsage: groqResult.tokenUsage,
          model: groqCfg.textModel,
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
        '[api/ai/regenerate] unexpected error:',
        sanitizeLogMessage(err instanceof Error ? err.message : 'unknown')
      );
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Có lỗi máy chủ khi tạo lại câu hỏi.',
      });
    } finally {
      rateLimiter.release(identity);
    }
  };
}

export default createRegenerateHandler();
