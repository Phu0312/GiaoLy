import dns from 'node:dns';
import { sanitizeLogMessage } from './security.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore in restricted runtimes without dns ordering support
}

export function parseGroqRetryWaitMs(
  retryAfterHeader: string | null | undefined,
  errorText: string,
  attempt: number,
  rateLimitResetHeader?: string | null
): number {
  const durationPattern =
    /(?:try again in\s+)?(?:(\d+)m)?\s*(\d+(?:\.\d+)?)(ms|s)\b/i;
  const textMatch = errorText.match(
    /try again in\s+(?:(\d+)m)?\s*(\d+(?:\.\d+)?)(ms|s)/i
  );
  const resetMatch =
    !textMatch && rateLimitResetHeader
      ? rateLimitResetHeader.match(durationPattern)
      : null;
  const match = textMatch ?? resetMatch;
  if (match) {
    const minutes = match[1] ? Number(match[1]) : 0;
    const value = Number(match[2]);
    const unit = match[3].toLowerCase();
    const rawMs =
      minutes * 60_000 + (unit === 'ms' ? value : value * 1000) + 600;
    if (Number.isFinite(rawMs)) {
      return Math.min(Math.max(1000, Math.ceil(rawMs)), 22_000);
    }
  }

  const headerSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
  if (Number.isFinite(headerSec) && headerSec > 0) {
    return Math.min(Math.max(1000, Math.ceil(headerSec * 1000 + 600)), 22_000);
  }

  return Math.min(2500 * Math.pow(2, attempt), 22_000);
}

export interface ModelTokenLimits {
  contextWindowTokens: number;
  maxCompletionTokensLimit: number;
  isReasoningModel: boolean;
}

export function getModelTokenLimits(model: string): ModelTokenLimits {
  const normalized = model.trim().toLowerCase();
  if (
    normalized === 'openai/gpt-oss-120b' ||
    normalized === 'openai/gpt-oss-20b'
  ) {
    return {
      contextWindowTokens: 131_072,
      maxCompletionTokensLimit: 65_536,
      isReasoningModel: true,
    };
  }
  return {
    contextWindowTokens: 32_768,
    maxCompletionTokensLimit: 8_192,
    isReasoningModel: normalized.startsWith('qwen/'),
  };
}

export function calculateCompletionTokenBudget(
  questionCount: number,
  model: string = 'openai/gpt-oss-120b'
): number {
  const limits = getModelTokenLimits(model);
  const safeCount = Math.max(1, Math.min(30, Math.trunc(questionCount || 1)));
  // Account for reasoning tokens (~1,600 buffer) + ~600 tokens per Vietnamese ABCD question with excerpt & explanation
  const rawBudget = 1_800 + safeCount * 600;
  return Math.min(
    limits.maxCompletionTokensLimit,
    Math.min(16_384, Math.max(4_096, rawBudget))
  );
}

export interface RequestTokenBreakdown {
  model: string;
  sourceChars: number;
  systemPromptChars: number;
  userPromptChars: number;
  schemaChars: number;
  estimatedInputTokens: number;
  outputTokenBudget: number;
  estimatedTotalTokens: number;
  contextWindowTokens: number;
  exceedsContextWindow: boolean;
}

export function estimateRequestTokenBreakdown(params: {
  model: string;
  messages: GroqChatMessage[];
  jsonSchema?: Record<string, unknown>;
  sourceChars?: number;
  outputTokenBudget: number;
}): RequestTokenBreakdown {
  const limits = getModelTokenLimits(params.model);
  let systemPromptChars = 0;
  let userPromptChars = 0;

  for (const msg of params.messages) {
    if (typeof msg.content === 'string') {
      if (msg.role === 'system') {
        systemPromptChars += msg.content.length;
      } else {
        userPromptChars += msg.content.length;
      }
    } else if (Array.isArray(msg.content)) {
      for (const part of msg.content) {
        if (part.type === 'text') {
          userPromptChars += part.text.length;
        } else {
          // Image tile token approximation in characters
          userPromptChars += 3_200;
        }
      }
    }
  }

  const schemaChars = params.jsonSchema
    ? JSON.stringify(params.jsonSchema).length
    : 0;
  // Vietnamese UTF-8 + JSON schema tokenization averages ~2.8 chars/token for text and ~3.5 chars/token for schema
  const estimatedInputTokens =
    Math.ceil((systemPromptChars + userPromptChars) / 2.8) +
    Math.ceil(schemaChars / 3.5) +
    120;
  const outputTokenBudget = Math.max(256, params.outputTokenBudget);
  const estimatedTotalTokens = estimatedInputTokens + outputTokenBudget;

  return {
    model: params.model,
    sourceChars: params.sourceChars ?? userPromptChars,
    systemPromptChars,
    userPromptChars,
    schemaChars,
    estimatedInputTokens,
    outputTokenBudget,
    estimatedTotalTokens,
    contextWindowTokens: limits.contextWindowTokens,
    exceedsContextWindow: estimatedTotalTokens > limits.contextWindowTokens,
  };
}

function logGroqSafeTelemetry(entry: {
  event: 'groq_request' | 'groq_response' | 'groq_retry' | 'groq_error';
  model: string;
  attempt: number;
  estimatedInputTokens: number;
  outputTokenBudget: number;
  httpStatus?: number;
  errorCode?: string;
  retryDelayMs?: number;
  promptTokens?: number;
  completionTokens?: number;
}): void {
  if (process.env.NODE_ENV === 'test') return;
  const safePayload = {
    ...entry,
    ts: new Date().toISOString(),
  };
  if (entry.event === 'groq_error' || entry.event === 'groq_retry') {
    console.warn('[groq-telemetry]', JSON.stringify(safePayload));
  } else {
    console.info('[groq-telemetry]', JSON.stringify(safePayload));
  }
}

export interface GroqConfig {
  apiKey: string;
  visionModel: string;
  textModel: string;
  timeoutMs: number;
  maxRetries: number;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
}

export class GroqApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly userMessageVi: string,
    public readonly retryAfterSec?: number
  ) {
    super(sanitizeLogMessage(userMessageVi));
    this.name = 'GroqApiError';
  }
}

export function getGroqConfig(env: NodeJS.ProcessEnv = process.env): GroqConfig {
  const timeoutParsed = Number(env.GROQ_TIMEOUT_MS);
  const retriesParsed = Number(env.GROQ_MAX_RETRIES);

  return {
    apiKey: (env.GROQ_API_KEY || '').trim(),
    visionModel: (env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b').trim(),
    textModel: (env.GROQ_TEXT_MODEL || 'openai/gpt-oss-120b').trim(),
    timeoutMs:
      Number.isFinite(timeoutParsed) && timeoutParsed >= 5000
        ? Math.min(timeoutParsed, 55_000)
        : 45_000,
    maxRetries:
      Number.isFinite(retriesParsed) && retriesParsed >= 0
        ? Math.min(Math.floor(retriesParsed), 3)
        : 2,
  };
}

export function supportsStrictJsonSchema(model: string): boolean {
  const normalized = model.trim().toLowerCase();
  return (
    normalized === 'openai/gpt-oss-120b' ||
    normalized === 'openai/gpt-oss-20b'
  );
}

export function extractJsonFromModelText(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      return JSON.parse(sliced);
    }
    throw new Error('INVALID_JSON_OUTPUT');
  }
}

export type GroqChatMessage =
  | { role: 'system' | 'user' | 'assistant'; content: string }
  | {
      role: 'user';
      content: Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string } }
      >;
    };

export interface CallGroqOptions {
  model: string;
  messages: GroqChatMessage[];
  jsonSchemaName: string;
  jsonSchema: Record<string, unknown>;
  temperature?: number;
  maxTokens?: number;
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
}

export interface CallGroqResult {
  parsedJson: unknown;
  tokenUsage: TokenUsage;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function callGroqStructuredJson(
  options: CallGroqOptions
): Promise<CallGroqResult> {
  const defaults = getGroqConfig();
  const apiKey = (options.apiKey ?? defaults.apiKey).trim();
  const timeoutMs = options.timeoutMs ?? defaults.timeoutMs;
  const maxRetries = options.maxRetries ?? defaults.maxRetries;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;

  if (!apiKey) {
    throw new GroqApiError(
      503,
      'GROQ_NOT_CONFIGURED',
      'Máy chủ chưa được cấu hình GROQ_API_KEY. Vui lòng thiết lập biến môi trường trên Vercel hoặc .env.local.'
    );
  }

  let useStrictSchema = supportsStrictJsonSchema(options.model);
  const modelLower = options.model.trim().toLowerCase();
  const isGptOssModel =
    modelLower === 'openai/gpt-oss-120b' ||
    modelLower === 'openai/gpt-oss-20b';
  let includeReasoningEffort =
    modelLower.startsWith('qwen/') || isGptOssModel;
  const reasoningEffortValue = isGptOssModel ? 'low' : 'none';
  const modelLimits = getModelTokenLimits(options.model);
  let currentMaxTokens = Math.min(
    modelLimits.maxCompletionTokensLimit,
    options.maxTokens ?? 4096
  );

  const initialBreakdown = estimateRequestTokenBreakdown({
    model: options.model,
    messages: options.messages,
    jsonSchema: options.jsonSchema,
    outputTokenBudget: currentMaxTokens,
  });

  if (initialBreakdown.exceedsContextWindow) {
    logGroqSafeTelemetry({
      event: 'groq_error',
      model: options.model,
      attempt: 0,
      estimatedInputTokens: initialBreakdown.estimatedInputTokens,
      outputTokenBudget: currentMaxTokens,
      httpStatus: 400,
      errorCode: 'PREFLIGHT_CONTEXT_EXCEEDED',
    });
    throw new GroqApiError(
      400,
      'PREFLIGHT_CONTEXT_EXCEEDED',
      'Tổng dung lượng yêu cầu (gồm hướng dẫn hệ thống, nội dung bài học, schema JSON và ngân sách câu trả lời) vượt quá giới hạn ngữ cảnh của mô hình AI. Hãy chọn ít bài học hơn hoặc giảm số câu hỏi mỗi lần tạo.'
    );
  }

  let lastError: GroqApiError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const payload: Record<string, unknown> = {
        model: options.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.2,
        max_completion_tokens: currentMaxTokens,
        response_format: useStrictSchema
          ? {
              type: 'json_schema',
              json_schema: {
                name: options.jsonSchemaName,
                strict: true,
                schema: options.jsonSchema,
              },
            }
          : { type: 'json_object' },
      };

      if (includeReasoningEffort) {
        payload.reasoning_effort = reasoningEffortValue;
      }

      logGroqSafeTelemetry({
        event: 'groq_request',
        model: options.model,
        attempt,
        estimatedInputTokens: initialBreakdown.estimatedInputTokens,
        outputTokenBudget: currentMaxTokens,
      });

      const response = await fetchImpl(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      clearTimeout(timer);

      if (!response.ok) {
        const rawErrorText = await response.text().catch(() => '');
        const errorText = sanitizeLogMessage(rawErrorText);
        const retryAfterHeader = response.headers?.get?.('retry-after');
        const resetTokensHeader = response.headers?.get?.(
          'x-ratelimit-reset-tokens'
        );
        const resetRequestsHeader = response.headers?.get?.(
          'x-ratelimit-reset-requests'
        );
        const remainingTokensHeader = response.headers?.get?.(
          'x-ratelimit-remaining-tokens'
        );
        const remainingRequestsHeader = response.headers?.get?.(
          'x-ratelimit-remaining-requests'
        );
        const retryAfterSec = retryAfterHeader
          ? Math.min(Math.max(1, Number(retryAfterHeader) || 2), 60)
          : undefined;

        let parsedErrorCode = '';
        let parsedErrorMessage = errorText;
        let hasFailedGeneration = false;
        try {
          const parsedErrObj = JSON.parse(rawErrorText) as {
            error?: {
              code?: string;
              type?: string;
              message?: string;
              failed_generation?: string;
            };
          };
          if (parsedErrObj?.error) {
            parsedErrorCode = String(parsedErrObj.error.code || '').trim();
            parsedErrorMessage = sanitizeLogMessage(
              String(parsedErrObj.error.message || errorText)
            );
            hasFailedGeneration =
              typeof parsedErrObj.error.failed_generation === 'string';
          }
        } catch {
          // Non-JSON error body; keep sanitized raw text
        }

        if (response.status === 401 || response.status === 403) {
          logGroqSafeTelemetry({
            event: 'groq_error',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: response.status,
            errorCode: 'GROQ_AUTH_FAILED',
          });
          throw new GroqApiError(
            502,
            'GROQ_AUTH_FAILED',
            'Xác thực với dịch vụ Groq AI không thành công. Vui lòng kiểm tra lại cấu hình máy chủ.'
          );
        }

        if (response.status === 404) {
          logGroqSafeTelemetry({
            event: 'groq_error',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 404,
            errorCode: 'GROQ_MODEL_UNAVAILABLE',
          });
          throw new GroqApiError(
            502,
            'GROQ_MODEL_UNAVAILABLE',
            `Mô hình AI (${options.model}) hiện không khả dụng. Vui lòng kiểm tra biến môi trường mô hình Groq.`
          );
        }

        if (response.status === 413) {
          logGroqSafeTelemetry({
            event: 'groq_error',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 413,
            errorCode: 'GROQ_CONTEXT_LENGTH_EXCEEDED',
          });
          throw new GroqApiError(
            400,
            'GROQ_CONTEXT_LENGTH_EXCEEDED',
            'Nội dung gửi sang AI vượt quá giới hạn kích thước request của máy chủ AI. Hãy chọn ít bài học hơn.'
          );
        }

        if (response.status === 400) {
          const isJsonGenerationFailure =
            parsedErrorCode === 'json_validate_failed' ||
            hasFailedGeneration ||
            /failed to validate json|failed to generate json|json_validate_failed|max_completion_tokens|reached max_tokens/i.test(
              parsedErrorMessage
            );

          if (isJsonGenerationFailure) {
            if (attempt < maxRetries) {
              currentMaxTokens = Math.min(
                modelLimits.maxCompletionTokensLimit,
                Math.min(16_384, Math.max(4_096, Math.round(currentMaxTokens * 1.6)))
              );
              if (attempt >= 1) {
                useStrictSchema = false;
              }
              logGroqSafeTelemetry({
                event: 'groq_retry',
                model: options.model,
                attempt,
                estimatedInputTokens: initialBreakdown.estimatedInputTokens,
                outputTokenBudget: currentMaxTokens,
                httpStatus: 400,
                errorCode: parsedErrorCode || 'GROQ_OUTPUT_TRUNCATED',
                retryDelayMs: 0,
              });
              continue;
            }
            logGroqSafeTelemetry({
              event: 'groq_error',
              model: options.model,
              attempt,
              estimatedInputTokens: initialBreakdown.estimatedInputTokens,
              outputTokenBudget: currentMaxTokens,
              httpStatus: 400,
              errorCode: 'GROQ_OUTPUT_TRUNCATED',
            });
            throw new GroqApiError(
              502,
              'GROQ_OUTPUT_TRUNCATED',
              'AI chưa hoàn tất cấu trúc JSON câu hỏi trong ngân sách token đầu ra. Vui lòng thử tạo lại.'
            );
          }

          const isContextLengthExceeded =
            parsedErrorCode === 'context_length_exceeded' ||
            /context_length_exceeded|maximum context length|context window|prompt is too long|reduce the length of the messages|request too large for model/i.test(
              parsedErrorMessage
            );

          if (isContextLengthExceeded) {
            logGroqSafeTelemetry({
              event: 'groq_error',
              model: options.model,
              attempt,
              estimatedInputTokens: initialBreakdown.estimatedInputTokens,
              outputTokenBudget: currentMaxTokens,
              httpStatus: 400,
              errorCode: 'GROQ_CONTEXT_LENGTH_EXCEEDED',
            });
            throw new GroqApiError(
              400,
              'GROQ_CONTEXT_LENGTH_EXCEEDED',
              'Nội dung gửi sang AI vượt quá giới hạn ngữ cảnh (context length) của mô hình. Hãy chọn ít bài học hơn hoặc giảm số câu hỏi mỗi lần tạo.'
            );
          }

          if (
            (useStrictSchema || includeReasoningEffort) &&
            attempt < maxRetries
          ) {
            useStrictSchema = false;
            includeReasoningEffort = false;
            logGroqSafeTelemetry({
              event: 'groq_retry',
              model: options.model,
              attempt,
              estimatedInputTokens: initialBreakdown.estimatedInputTokens,
              outputTokenBudget: currentMaxTokens,
              httpStatus: 400,
              errorCode: parsedErrorCode || 'GROQ_SCHEMA_FALLBACK',
              retryDelayMs: 0,
            });
            continue;
          }

          logGroqSafeTelemetry({
            event: 'groq_error',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 400,
            errorCode: 'GROQ_BAD_REQUEST',
          });
          throw new GroqApiError(
            400,
            'GROQ_BAD_REQUEST',
            'Dữ liệu gửi sang AI không hợp lệ hoặc mô hình không hỗ trợ cấu trúc yêu cầu.'
          );
        }

        if (response.status === 429) {
          const isTpmLimit =
            /tokens per minute|\btpm\b|token.*rate limit/i.test(
              parsedErrorMessage
            ) || remainingTokensHeader === '0';
          const isRpmLimit =
            !isTpmLimit &&
            (/requests per minute|\brpm\b|requests per day|\brpd\b|request.*rate limit/i.test(
              parsedErrorMessage
            ) ||
              remainingRequestsHeader === '0');

          const rateLimitCode = isTpmLimit
            ? 'GROQ_TPM_LIMIT'
            : isRpmLimit
              ? 'GROQ_RPM_LIMIT'
              : 'GROQ_RATE_LIMITED';

          const rateLimitMsgVi = isTpmLimit
            ? 'Chạm giới hạn token mỗi phút (TPM) của dịch vụ AI. Vui lòng đợi vài giây rồi thử lại.'
            : isRpmLimit
              ? 'Chạm giới hạn số lượt gọi mỗi phút (RPM) của dịch vụ AI. Vui lòng đợi vài giây rồi thử lại.'
              : 'Dịch vụ AI đang bận hoặc chạm ngưỡng lượt gọi. Vui lòng đợi vài giây rồi thử lại.';

          const backoffMs = parseGroqRetryWaitMs(
            retryAfterHeader,
            rawErrorText,
            attempt,
            resetTokensHeader || resetRequestsHeader
          );
          const effectiveRetrySec = Math.max(
            retryAfterSec ?? 0,
            Math.ceil(backoffMs / 1000)
          );
          lastError = new GroqApiError(
            429,
            rateLimitCode,
            rateLimitMsgVi,
            effectiveRetrySec
          );
          if (attempt < maxRetries) {
            logGroqSafeTelemetry({
              event: 'groq_retry',
              model: options.model,
              attempt,
              estimatedInputTokens: initialBreakdown.estimatedInputTokens,
              outputTokenBudget: currentMaxTokens,
              httpStatus: 429,
              errorCode: rateLimitCode,
              retryDelayMs: backoffMs,
            });
            await sleepImpl(backoffMs);
            continue;
          }
          logGroqSafeTelemetry({
            event: 'groq_error',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 429,
            errorCode: rateLimitCode,
            retryDelayMs: backoffMs,
          });
          throw lastError;
        }

        if (response.status >= 500) {
          const serverRetryMs = 600 * Math.pow(2, attempt);
          lastError = new GroqApiError(
            502,
            'GROQ_UPSTREAM_ERROR',
            'Dịch vụ Groq AI tạm thời gián đoạn. Dữ liệu của bạn vẫn được giữ nguyên, hãy thử lại.'
          );
          if (attempt < maxRetries) {
            logGroqSafeTelemetry({
              event: 'groq_retry',
              model: options.model,
              attempt,
              estimatedInputTokens: initialBreakdown.estimatedInputTokens,
              outputTokenBudget: currentMaxTokens,
              httpStatus: response.status,
              errorCode: 'GROQ_UPSTREAM_ERROR',
              retryDelayMs: serverRetryMs,
            });
            await sleepImpl(serverRetryMs);
            continue;
          }
          throw lastError;
        }

        throw new GroqApiError(
          502,
          'GROQ_ERROR',
          'Không thể xử lý yêu cầu với Groq AI lúc này.'
        );
      }

      const completion = (await response.json()) as {
        choices?: Array<{
          finish_reason?: string | null;
          message?: { content?: string | null };
        }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      const finishReason = completion?.choices?.[0]?.finish_reason;
      const rawContent = completion?.choices?.[0]?.message?.content;
      if (!rawContent || typeof rawContent !== 'string') {
        if (finishReason === 'length' && attempt < maxRetries) {
          currentMaxTokens = Math.min(
            modelLimits.maxCompletionTokensLimit,
            Math.min(16_384, Math.round(currentMaxTokens * 1.6))
          );
          logGroqSafeTelemetry({
            event: 'groq_retry',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 200,
            errorCode: 'FINISH_REASON_LENGTH',
            retryDelayMs: 0,
          });
          continue;
        }
        throw new GroqApiError(
          502,
          'EMPTY_AI_RESPONSE',
          'AI không trả về dữ liệu văn bản hợp lệ.'
        );
      }

      let parsedJson: unknown;
      try {
        parsedJson = extractJsonFromModelText(rawContent);
      } catch {
        if (finishReason === 'length' && attempt < maxRetries) {
          currentMaxTokens = Math.min(
            modelLimits.maxCompletionTokensLimit,
            Math.min(16_384, Math.round(currentMaxTokens * 1.6))
          );
          logGroqSafeTelemetry({
            event: 'groq_retry',
            model: options.model,
            attempt,
            estimatedInputTokens: initialBreakdown.estimatedInputTokens,
            outputTokenBudget: currentMaxTokens,
            httpStatus: 200,
            errorCode: 'TRUNCATED_JSON_LENGTH',
            retryDelayMs: 0,
          });
          continue;
        }
        throw new GroqApiError(
          502,
          'INVALID_AI_JSON',
          'AI trả về dữ liệu sai định dạng JSON. Vui lòng thử lại.'
        );
      }

      const usageResult: TokenUsage = {
        promptTokens: Number(completion?.usage?.prompt_tokens ?? 0),
        completionTokens: Number(completion?.usage?.completion_tokens ?? 0),
        totalTokens: Number(completion?.usage?.total_tokens ?? 0),
        model: options.model,
      };

      logGroqSafeTelemetry({
        event: 'groq_response',
        model: options.model,
        attempt,
        estimatedInputTokens: initialBreakdown.estimatedInputTokens,
        outputTokenBudget: currentMaxTokens,
        httpStatus: 200,
        promptTokens: usageResult.promptTokens,
        completionTokens: usageResult.completionTokens,
      });

      return {
        parsedJson,
        tokenUsage: usageResult,
      };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof GroqApiError) {
        lastError = err;
        if (err.code === 'INVALID_AI_JSON' || err.status < 500 && err.status !== 429) {
          throw err;
        }
        if (attempt >= maxRetries) throw err;
        continue;
      }

      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort|timeout/i.test(err.message));

      lastError = new GroqApiError(
        isAbort ? 504 : 502,
        isAbort ? 'GROQ_TIMEOUT' : 'GROQ_NETWORK_ERROR',
        isAbort
          ? 'Yêu cầu đọc/tạo câu hỏi AI mất quá nhiều thời gian và đã tự dừng. Dữ liệu của bạn vẫn được giữ an toàn.'
          : 'Không thể kết nối đến máy chủ Groq AI. Vui lòng kiểm tra mạng và thử lại.'
      );

      if (attempt < maxRetries) {
        await sleepImpl(500 * Math.pow(2, attempt));
        continue;
      }
      throw lastError;
    }
  }

  throw (
    lastError ??
    new GroqApiError(502, 'GROQ_UNKNOWN', 'Có lỗi xảy ra khi gọi dịch vụ Groq AI.')
  );
}
