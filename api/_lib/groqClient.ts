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
  attempt: number
): number {
  const match = errorText.match(
    /try again in\s+(?:(\d+)m)?\s*(\d+(?:\.\d+)?)(ms|s)/i
  );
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
  let includeReasoningEffort = options.model.toLowerCase().startsWith('qwen/');

  let lastError: GroqApiError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const payload: Record<string, unknown> = {
        model: options.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 4096,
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
        payload.reasoning_effort = 'none';
      }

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
        const retryAfterSec = retryAfterHeader
          ? Math.min(Math.max(1, Number(retryAfterHeader) || 2), 60)
          : undefined;

        if (response.status === 401 || response.status === 403) {
          throw new GroqApiError(
            502,
            'GROQ_AUTH_FAILED',
            'Xác thực với dịch vụ Groq AI không thành công. Vui lòng kiểm tra lại cấu hình máy chủ.'
          );
        }

        if (response.status === 404) {
          throw new GroqApiError(
            502,
            'GROQ_MODEL_UNAVAILABLE',
            `Mô hình AI (${options.model}) hiện không khả dụng. Vui lòng kiểm tra biến môi trường mô hình Groq.`
          );
        }

        if (response.status === 400) {
          if (
            (useStrictSchema || includeReasoningEffort) &&
            attempt < maxRetries
          ) {
            useStrictSchema = false;
            includeReasoningEffort = false;
            continue;
          }
          const isTooLarge = /too large|context|length|token|max_tokens|size/i.test(
            errorText
          );
          throw new GroqApiError(
            400,
            'GROQ_BAD_REQUEST',
            isTooLarge
              ? 'Nội dung gửi sang AI vượt quá giới hạn token mỗi lượt. Hãy chọn ít trang hơn hoặc giảm số câu hỏi mỗi lần tạo.'
              : 'Dữ liệu gửi sang AI không hợp lệ hoặc mô hình không hỗ trợ cấu trúc yêu cầu.'
          );
        }

        if (response.status === 429) {
          const backoffMs = parseGroqRetryWaitMs(
            retryAfterHeader,
            rawErrorText,
            attempt
          );
          const effectiveRetrySec = Math.max(
            retryAfterSec ?? 0,
            Math.ceil(backoffMs / 1000)
          );
          lastError = new GroqApiError(
            429,
            'GROQ_RATE_LIMITED',
            'Dịch vụ AI đang bận hoặc chạm ngưỡng lượt gọi. Vui lòng đợi vài giây rồi thử lại.',
            effectiveRetrySec
          );
          if (attempt < maxRetries) {
            await sleepImpl(backoffMs);
            continue;
          }
          throw lastError;
        }

        if (response.status >= 500) {
          lastError = new GroqApiError(
            502,
            'GROQ_UPSTREAM_ERROR',
            'Dịch vụ Groq AI tạm thời gián đoạn. Dữ liệu của bạn vẫn được giữ nguyên, hãy thử lại.'
          );
          if (attempt < maxRetries) {
            await sleepImpl(600 * Math.pow(2, attempt));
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
        choices?: Array<{ message?: { content?: string | null } }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      const rawContent = completion?.choices?.[0]?.message?.content;
      if (!rawContent || typeof rawContent !== 'string') {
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
        throw new GroqApiError(
          502,
          'INVALID_AI_JSON',
          'AI trả về dữ liệu sai định dạng JSON. Vui lòng thử lại.'
        );
      }

      return {
        parsedJson,
        tokenUsage: {
          promptTokens: Number(completion?.usage?.prompt_tokens ?? 0),
          completionTokens: Number(completion?.usage?.completion_tokens ?? 0),
          totalTokens: Number(completion?.usage?.total_tokens ?? 0),
          model: options.model,
        },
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
