import {
  ApiRequest,
  ApiResponse,
  parseJsonBody,
  sendJson,
  verifyRequestMethodAndOrigin,
} from '../_lib/http.js';
import {
  detectPromptInjectionPatterns,
  getHashedClientIdentity,
  RateLimiter,
  sanitizeLogMessage,
  sharedRateLimiter,
  verifyAccessGuard,
} from '../_lib/security.js';
import {
  GENERATE_JSON_SCHEMA,
  generateRequestSchema,
  generateResponseSchema,
  MAX_GENERATE_BATCH_SIZE,
  normalizeGeneratePayload,
} from '../_lib/schemas.js';
import {
  callGroqStructuredJson,
  CallGroqOptions,
  CallGroqResult,
  getGroqConfig,
  GroqApiError,
  GroqConfig,
} from '../_lib/groqClient.js';
import { buildGenerateMessages } from '../_lib/prompts.js';
import {
  AiQuestionOutput,
  postProcessGeneratedQuestions,
} from '../_lib/qualityValidator.js';

const MAX_GENERATE_BODY_BYTES = 250_000;

export interface DifficultyBatchQuota {
  batchCount: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
}

export function splitDifficultyCountsIntoBatches(
  easyCount: number,
  mediumCount: number,
  hardCount: number,
  maxBatchSize: number = MAX_GENERATE_BATCH_SIZE
): DifficultyBatchQuota[] {
  let remE = Math.max(0, easyCount);
  let remM = Math.max(0, mediumCount);
  let remH = Math.max(0, hardCount);
  const batches: DifficultyBatchQuota[] = [];

  while (remE + remM + remH > 0) {
    const cap = Math.max(1, maxBatchSize);
    let takeE = 0;
    let takeM = 0;
    let takeH = 0;
    let used = 0;

    while (used < cap && remE + remM + remH > 0) {
      if (remE > 0 && used < cap) {
        takeE++;
        remE--;
        used++;
      }
      if (remM > 0 && used < cap) {
        takeM++;
        remM--;
        used++;
      }
      if (remH > 0 && used < cap) {
        takeH++;
        remH--;
        used++;
      }
    }

    batches.push({
      batchCount: used,
      easyCount: takeE,
      mediumCount: takeM,
      hardCount: takeH,
    });
  }

  return batches;
}

export interface GenerateHandlerDeps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  accessCodeOverride?: string;
}

export function createGenerateHandler(deps: GenerateHandlerDeps = {}) {
  const rateLimiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;

  return async function generateHandler(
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
            'Bạn đã gửi quá nhiều yêu cầu tạo đề trong thời gian ngắn. Vui lòng đợi một lát rồi thử lại.',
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
      const bodyResult = await parseJsonBody(req, MAX_GENERATE_BODY_BYTES);
      if (!bodyResult.ok) {
        sendJson(res, bodyResult.status, {
          code: bodyResult.code,
          error: bodyResult.error,
        });
        return;
      }

      const parsedInput = generateRequestSchema.safeParse(bodyResult.data);
      if (!parsedInput.success) {
        const firstIssue =
          parsedInput.error.issues[0]?.message ||
          'Thiết lập tạo câu hỏi không hợp lệ.';
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error: firstIssue,
        });
        return;
      }

      const {
        extractedPages,
        config: quizConfig,
        selectedPageNumbers,
        existingQuestionContents = [],
      } = parsedInput.data;

      const activePages =
        selectedPageNumbers && selectedPageNumbers.length > 0
          ? extractedPages.filter((p) =>
              selectedPageNumbers.includes(p.pageNumber)
            )
          : extractedPages;

      if (activePages.length === 0) {
        sendJson(res, 400, {
          code: 'NO_PAGES_SELECTED',
          error: 'Vui lòng chọn ít nhất một trang tài liệu để tạo câu hỏi.',
        });
        return;
      }

      const combinedTextForCheck = activePages
        .map(
          (p) =>
            `${p.lessonTitle} ${p.mainSummary} ${p.blocks.map((b) => b.text).join(' ')}`
        )
        .join(' ')
        .trim();

      if (combinedTextForCheck.length < 35) {
        sendJson(res, 200, {
          sufficientContent: false,
          insufficientReason:
            'Nội dung đã trích xuất quá ngắn để tạo câu hỏi rõ nghĩa mà không suy diễn ngoài sách.',
          suggestedMaxQuestions: 0,
          questions: [],
          tokenUsage: {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            model: getConfig().textModel,
          },
          model: getConfig().textModel,
          promptInjectionDetected: false,
        });
        return;
      }

      const promptInjectionDetected =
        detectPromptInjectionPatterns(combinedTextForCheck);

      const groqCfg = getConfig();
      const batches = splitDifficultyCountsIntoBatches(
        quizConfig.easyCount,
        quizConfig.mediumCount,
        quizConfig.hardCount,
        MAX_GENERATE_BATCH_SIZE
      );

      const collectedRaw: AiQuestionOutput[] = [];
      const runningContents = [...existingQuestionContents];
      let sufficientContent = true;
      let insufficientReason = '';
      let suggestedMaxQuestions = quizConfig.totalQuestions;
      let promptTokens = 0;
      let completionTokens = 0;
      let totalTokens = 0;

      for (const batch of batches) {
        const messages = buildGenerateMessages(activePages, {
          batchCount: batch.batchCount,
          easyCount: batch.easyCount,
          mediumCount: batch.mediumCount,
          hardCount: batch.hardCount,
          ageGroup: quizConfig.ageGroup,
          focusTopic: quizConfig.focusTopic,
          strictness: quizConfig.strictness,
          existingQuestionContents: runningContents,
        });

        const groqResult = await callGroq({
          model: groqCfg.textModel,
          messages,
          jsonSchemaName: 'catechism_quiz_generation',
          jsonSchema: GENERATE_JSON_SCHEMA,
          temperature: 0.25,
          maxTokens: 2000,
          apiKey: groqCfg.apiKey,
          timeoutMs: groqCfg.timeoutMs,
          maxRetries: groqCfg.maxRetries,
        });

        promptTokens += groqResult.tokenUsage.promptTokens;
        completionTokens += groqResult.tokenUsage.completionTokens;
        totalTokens += groqResult.tokenUsage.totalTokens;

        const parsedBatch = generateResponseSchema.safeParse(
          normalizeGeneratePayload(groqResult.parsedJson, batch.batchCount)
        );
        if (!parsedBatch.success) {
          sendJson(res, 502, {
            code: 'AI_SCHEMA_INVALID',
            error:
              'Bộ câu hỏi AI trả về chưa khớp cấu trúc hợp lệ. Vui lòng thử tạo lại.',
          });
          return;
        }

        collectedRaw.push(...parsedBatch.data.questions);
        for (const q of parsedBatch.data.questions) {
          runningContents.push(q.content);
        }

        if (!parsedBatch.data.sufficientContent) {
          sufficientContent = false;
          insufficientReason =
            parsedBatch.data.insufficientReason ||
            'Nội dung nguồn chưa đủ ý đa dạng để tạo thêm câu hỏi mà không lặp lại.';
          suggestedMaxQuestions = collectedRaw.length;
          break;
        }
      }

      const processedQuestions = postProcessGeneratedQuestions(
        collectedRaw,
        activePages,
        quizConfig.difficultyOrder,
        existingQuestionContents
      );

      if (processedQuestions.length < quizConfig.totalQuestions) {
        sufficientContent = false;
        suggestedMaxQuestions = processedQuestions.length;
        if (!insufficientReason) {
          insufficientReason = `Nội dung đã trích xuất chỉ đủ để tạo ${processedQuestions.length} câu hỏi rõ ràng, không trùng lặp (bạn yêu cầu ${quizConfig.totalQuestions} câu).`;
        }
      }

      sendJson(
        res,
        200,
        {
          sufficientContent,
          insufficientReason,
          suggestedMaxQuestions,
          questions: processedQuestions,
          tokenUsage: {
            promptTokens,
            completionTokens,
            totalTokens,
            model: groqCfg.textModel,
          },
          model: groqCfg.textModel,
          promptInjectionDetected,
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
        '[api/ai/generate] unexpected error:',
        sanitizeLogMessage(err instanceof Error ? err.message : 'unknown')
      );
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Có lỗi máy chủ khi tạo câu hỏi AI. Vui lòng thử lại.',
      });
    } finally {
      rateLimiter.release(identity);
    }
  };
}

export default createGenerateHandler();
