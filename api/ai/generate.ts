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
  calculateCompletionTokenBudget,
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
  const total = remE + remM + remH;
  if (total === 0) return [];

  const cap = Math.max(1, maxBatchSize);
  // Conditional batching: do NOT split when total fits within a single batch
  if (total <= cap) {
    return [
      {
        batchCount: total,
        easyCount: remE,
        mediumCount: remM,
        hardCount: remH,
      },
    ];
  }

  // Balanced batching (e.g. 3–5 questions/batch when cap=5: 10 -> 5+5, 6 -> 3+3, 7 -> 4+3)
  const numBatches = Math.ceil(total / cap);
  const baseSize = Math.floor(total / numBatches);
  const remainder = total % numBatches;
  const batches: DifficultyBatchQuota[] = [];

  for (let b = 0; b < numBatches; b++) {
    const targetBatchSize = baseSize + (b < remainder ? 1 : 0);
    let takeE = 0;
    let takeM = 0;
    let takeH = 0;
    let used = 0;

    while (used < targetBatchSize && remE + remM + remH > 0) {
      if (remE > 0 && used < targetBatchSize) {
        takeE++;
        remE--;
        used++;
      }
      if (remM > 0 && used < targetBatchSize) {
        takeM++;
        remM--;
        used++;
      }
      if (remH > 0 && used < targetBatchSize) {
        takeH++;
        remH--;
        used++;
      }
    }

    if (used > 0) {
      batches.push({
        batchCount: used,
        easyCount: takeE,
        mediumCount: takeM,
        hardCount: takeH,
      });
    }
  }

  return batches;
}

export function reconcileBatchDifficulties(
  questions: AiQuestionOutput[],
  quota: DifficultyBatchQuota
): AiQuestionOutput[] {
  if (questions.length !== quota.batchCount) {
    return questions;
  }

  const targetSlots: Array<'Dễ' | 'Trung bình' | 'Khó'> = [];
  const counts = {
    Dễ: quota.easyCount,
    'Trung bình': quota.mediumCount,
    Khó: quota.hardCount,
  };

  // First pass: keep valid matching labels within quota
  const remainingIndices: number[] = [];
  const result = questions.map((q) => ({ ...q }));

  for (let i = 0; i < result.length; i++) {
    const diff = result[i].difficulty;
    if (counts[diff] > 0) {
      counts[diff]--;
    } else {
      remainingIndices.push(i);
    }
  }

  for (let i = 0; i < counts['Dễ']; i++) targetSlots.push('Dễ');
  for (let i = 0; i < counts['Trung bình']; i++) targetSlots.push('Trung bình');
  for (let i = 0; i < counts['Khó']; i++) targetSlots.push('Khó');

  for (let idx = 0; idx < remainingIndices.length && idx < targetSlots.length; idx++) {
    result[remainingIndices[idx]].difficulty = targetSlots[idx];
  }

  return result;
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
          insufficientReason: `Nội dung bài học chưa đủ để tạo ${quizConfig.totalQuestions} câu hỏi không trùng ý.`,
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

      const buildRemainingQuota = (fromBatchIndex: number) => {
        const rest = batches.slice(fromBatchIndex);
        const remEasy = rest.reduce((s, b) => s + b.easyCount, 0);
        const remMed = rest.reduce((s, b) => s + b.mediumCount, 0);
        const remHard = rest.reduce((s, b) => s + b.hardCount, 0);
        return {
          totalQuestions: remEasy + remMed + remHard,
          easyCount: remEasy,
          mediumCount: remMed,
          hardCount: remHard,
        };
      };

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = batches[batchIndex];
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

        let groqResult: CallGroqResult;
        try {
          groqResult = await callGroq({
            model: groqCfg.textModel,
            messages,
            jsonSchemaName: 'catechism_quiz_generation',
            jsonSchema: GENERATE_JSON_SCHEMA,
            temperature: 0.25,
            maxTokens: calculateCompletionTokenBudget(
              batch.batchCount,
              groqCfg.textModel
            ),
            apiKey: groqCfg.apiKey,
            timeoutMs: groqCfg.timeoutMs,
            maxRetries: groqCfg.maxRetries,
          });
        } catch (batchErr) {
          if (collectedRaw.length > 0) {
            const partialQuestions = postProcessGeneratedQuestions(
              collectedRaw,
              activePages,
              quizConfig.difficultyOrder,
              existingQuestionContents
            );
            const remainingQuota = buildRemainingQuota(batchIndex);
            const status =
              batchErr instanceof GroqApiError ? batchErr.status : 502;
            const code =
              batchErr instanceof GroqApiError
                ? batchErr.code
                : 'BATCH_PARTIAL_ERROR';
            const errorMsg =
              batchErr instanceof GroqApiError
                ? batchErr.userMessageVi
                : 'Một lượt tạo câu hỏi gặp sự cố. Các câu đã tạo hợp lệ vẫn được giữ lại.';
            sendJson(
              res,
              status,
              {
                code,
                error: errorMsg,
                retryAfterSec:
                  batchErr instanceof GroqApiError
                    ? batchErr.retryAfterSec
                    : undefined,
                partialQuestions,
                remainingQuota,
                tokenUsage: {
                  promptTokens,
                  completionTokens,
                  totalTokens,
                  model: groqCfg.textModel,
                },
              },
              batchErr instanceof GroqApiError && batchErr.retryAfterSec
                ? { 'Retry-After': String(batchErr.retryAfterSec) }
                : {}
            );
            return;
          }
          throw batchErr;
        }

        promptTokens += groqResult.tokenUsage.promptTokens;
        completionTokens += groqResult.tokenUsage.completionTokens;
        totalTokens += groqResult.tokenUsage.totalTokens;

        const parsedBatch = generateResponseSchema.safeParse(
          normalizeGeneratePayload(groqResult.parsedJson, batch.batchCount)
        );
        if (!parsedBatch.success) {
          if (collectedRaw.length > 0) {
            const partialQuestions = postProcessGeneratedQuestions(
              collectedRaw,
              activePages,
              quizConfig.difficultyOrder,
              existingQuestionContents
            );
            sendJson(res, 502, {
              code: 'AI_SCHEMA_INVALID',
              error:
                'Một phần câu hỏi AI trả về chưa khớp cấu trúc hợp lệ. Các câu hợp lệ đã được giữ lại để bạn thử lại phần còn thiếu.',
              partialQuestions,
              remainingQuota: buildRemainingQuota(batchIndex),
            });
            return;
          }
          sendJson(res, 502, {
            code: 'AI_SCHEMA_INVALID',
            error:
              'Bộ câu hỏi AI trả về chưa khớp cấu trúc hợp lệ. Vui lòng thử tạo lại.',
          });
          return;
        }

        const reconciledBatchQuestions = reconcileBatchDifficulties(
          parsedBatch.data.questions,
          batch
        );

        collectedRaw.push(...reconciledBatchQuestions);
        for (const q of reconciledBatchQuestions) {
          runningContents.push(q.content);
        }

        if (!parsedBatch.data.sufficientContent) {
          sufficientContent = false;
          insufficientReason = `Nội dung bài học chưa đủ để tạo ${quizConfig.totalQuestions} câu hỏi không trùng ý.`;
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
        insufficientReason = `Nội dung bài học chưa đủ để tạo ${quizConfig.totalQuestions} câu hỏi không trùng ý (hiện chỉ đủ dữ liệu tạo ${processedQuestions.length} câu bám sát bài).`;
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
