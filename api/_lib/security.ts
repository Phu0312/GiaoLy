import crypto from 'node:crypto';
import { ApiRequest, getHeader } from './http.js';

export interface AccessGuardResult {
  ok: boolean;
  status?: number;
  code?: string;
  error?: string;
}

export function verifyAccessGuard(
  req: ApiRequest,
  expectedCodeOverride?: string
): AccessGuardResult {
  const expected = (
    expectedCodeOverride !== undefined
      ? expectedCodeOverride
      : process.env.AI_ACCESS_CODE || ''
  ).trim();

  if (!expected) {
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        status: 503,
        code: 'ACCESS_GUARD_NOT_CONFIGURED',
        error: 'Tính năng AI chưa được cấu hình mã truy cập trên máy chủ.',
      };
    }
    return { ok: true };
  }

  const provided = (getHeader(req, 'x-ai-access-code') || '').trim();
  if (!provided) {
    return {
      ok: false,
      status: 401,
      code: 'ACCESS_CODE_REQUIRED',
      error: 'Vui lòng nhập mã truy cập AI dành cho giáo lý viên.',
    };
  }

  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  const providedDigest = crypto.createHash('sha256').update(provided).digest();

  if (!crypto.timingSafeEqual(expectedDigest, providedDigest)) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_ACCESS_CODE',
      error: 'Mã truy cập AI không chính xác.',
    };
  }

  return { ok: true };
}

export function getHashedClientIdentity(req: ApiRequest): string {
  const forwarded = getHeader(req, 'x-forwarded-for');
  const firstIp = forwarded ? forwarded.split(',')[0]?.trim() : '';
  const realIp = getHeader(req, 'x-real-ip')?.trim();
  const remoteIp = req.socket?.remoteAddress?.trim();
  const clientSession = (getHeader(req, 'x-client-session-id') || 'anon')
    .trim()
    .slice(0, 64);

  const rawIp = firstIp || realIp || remoteIp || 'local';
  const salt = process.env.RATE_LIMIT_SALT || 'little-faith-rl-v1';

  return crypto
    .createHash('sha256')
    .update(`${salt}:${rawIp}:${clientSession}`)
    .digest('hex')
    .slice(0, 32);
}

export interface RateLimitConfig {
  perMinute: number;
  perHour: number;
  perDay: number;
  maxConcurrency: number;
  nowFn?: () => number;
  upstashUrl?: string;
  upstashToken?: string;
  fetchImpl?: typeof fetch;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSec: number;
  reason?:
    | 'rate_limit_minute'
    | 'rate_limit_hour'
    | 'daily_quota'
    | 'concurrency_limit';
}

interface BucketWindow {
  count: number;
  resetAt: number;
}

function readPositiveIntEnv(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export class RateLimiter {
  private minuteBuckets = new Map<string, BucketWindow>();
  private hourBuckets = new Map<string, BucketWindow>();
  private dayBuckets = new Map<string, BucketWindow>();
  private activeConcurrency = new Map<string, number>();

  private config: Required<
    Pick<
      RateLimitConfig,
      'perMinute' | 'perHour' | 'perDay' | 'maxConcurrency' | 'nowFn'
    >
  > &
    Pick<RateLimitConfig, 'upstashUrl' | 'upstashToken' | 'fetchImpl'>;

  constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = {
      perMinute:
        config.perMinute !== undefined
          ? config.perMinute
          : Math.max(30, readPositiveIntEnv('AI_RATE_LIMIT_PER_MIN', 30)),
      perHour: config.perHour ?? readPositiveIntEnv('AI_RATE_LIMIT_PER_HOUR', 60),
      perDay: config.perDay ?? readPositiveIntEnv('AI_DAILY_REQUEST_LIMIT', 120),
      maxConcurrency:
        config.maxConcurrency ?? readPositiveIntEnv('AI_MAX_CONCURRENCY', 4),
      nowFn: config.nowFn ?? (() => Date.now()),
      upstashUrl: config.upstashUrl ?? process.env.UPSTASH_REDIS_REST_URL,
      upstashToken: config.upstashToken ?? process.env.UPSTASH_REDIS_REST_TOKEN,
      fetchImpl: config.fetchImpl ?? globalThis.fetch,
    };
  }

  private consumeWindow(
    map: Map<string, BucketWindow>,
    key: string,
    limit: number,
    windowMs: number,
    now: number
  ): { allowed: boolean; count: number; retryAfterSec: number } {
    if (map.size > 5000) {
      for (const [k, v] of map.entries()) {
        if (v.resetAt <= now) map.delete(k);
      }
    }

    const existing = map.get(key);
    if (!existing || existing.resetAt <= now) {
      map.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, count: 1, retryAfterSec: 0 };
    }

    if (existing.count >= limit) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      return { allowed: false, count: existing.count, retryAfterSec };
    }

    existing.count += 1;
    return { allowed: true, count: existing.count, retryAfterSec: 0 };
  }

  private async tryUpstashCheck(
    identity: string
  ): Promise<RateLimitDecision | null> {
    if (!this.config.upstashUrl || !this.config.upstashToken || !this.config.fetchImpl) {
      return null;
    }

    try {
      const baseUrl = this.config.upstashUrl.replace(/\/$/, '');
      const pipelineRes = await this.config.fetchImpl(`${baseUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.upstashToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', `lf:rl:m:${identity}`],
          ['EXPIRE', `lf:rl:m:${identity}`, 60, 'NX'],
          ['INCR', `lf:rl:h:${identity}`],
          ['EXPIRE', `lf:rl:h:${identity}`, 3600, 'NX'],
          ['INCR', `lf:rl:d:${identity}`],
          ['EXPIRE', `lf:rl:d:${identity}`, 86400, 'NX'],
        ]),
      });

      if (!pipelineRes.ok) return null;
      const results = (await pipelineRes.json()) as Array<{ result?: number }>;
      const mCount = Number(results?.[0]?.result ?? 0);
      const hCount = Number(results?.[2]?.result ?? 0);
      const dCount = Number(results?.[4]?.result ?? 0);

      if (mCount > this.config.perMinute) {
        return {
          allowed: false,
          remaining: 0,
          limit: this.config.perMinute,
          retryAfterSec: 60,
          reason: 'rate_limit_minute',
        };
      }
      if (hCount > this.config.perHour) {
        return {
          allowed: false,
          remaining: 0,
          limit: this.config.perHour,
          retryAfterSec: 600,
          reason: 'rate_limit_hour',
        };
      }
      if (dCount > this.config.perDay) {
        return {
          allowed: false,
          remaining: 0,
          limit: this.config.perDay,
          retryAfterSec: 3600,
          reason: 'daily_quota',
        };
      }

      return {
        allowed: true,
        remaining: Math.max(0, this.config.perMinute - mCount),
        limit: this.config.perMinute,
        retryAfterSec: 0,
      };
    } catch {
      return null;
    }
  }

  async checkAndAcquire(identity: string): Promise<RateLimitDecision> {
    const active = this.activeConcurrency.get(identity) ?? 0;
    if (active >= this.config.maxConcurrency) {
      return {
        allowed: false,
        remaining: 0,
        limit: this.config.perMinute,
        retryAfterSec: 5,
        reason: 'concurrency_limit',
      };
    }

    const remoteDecision = await this.tryUpstashCheck(identity);
    if (remoteDecision) {
      if (!remoteDecision.allowed) return remoteDecision;
      this.activeConcurrency.set(identity, active + 1);
      return remoteDecision;
    }

    const now = this.config.nowFn();
    const minCheck = this.consumeWindow(
      this.minuteBuckets,
      identity,
      this.config.perMinute,
      60_000,
      now
    );
    if (!minCheck.allowed) {
      return {
        allowed: false,
        remaining: 0,
        limit: this.config.perMinute,
        retryAfterSec: minCheck.retryAfterSec,
        reason: 'rate_limit_minute',
      };
    }

    const hourCheck = this.consumeWindow(
      this.hourBuckets,
      identity,
      this.config.perHour,
      3_600_000,
      now
    );
    if (!hourCheck.allowed) {
      return {
        allowed: false,
        remaining: 0,
        limit: this.config.perHour,
        retryAfterSec: hourCheck.retryAfterSec,
        reason: 'rate_limit_hour',
      };
    }

    const dayCheck = this.consumeWindow(
      this.dayBuckets,
      identity,
      this.config.perDay,
      86_400_000,
      now
    );
    if (!dayCheck.allowed) {
      return {
        allowed: false,
        remaining: 0,
        limit: this.config.perDay,
        retryAfterSec: dayCheck.retryAfterSec,
        reason: 'daily_quota',
      };
    }

    this.activeConcurrency.set(identity, active + 1);
    return {
      allowed: true,
      remaining: Math.max(0, this.config.perMinute - minCheck.count),
      limit: this.config.perMinute,
      retryAfterSec: 0,
    };
  }

  release(identity: string): void {
    const active = this.activeConcurrency.get(identity) ?? 0;
    if (active <= 1) {
      this.activeConcurrency.delete(identity);
    } else {
      this.activeConcurrency.set(identity, active - 1);
    }
  }
}

export const sharedRateLimiter = new RateLimiter();

export function sanitizeLogMessage(input: string): string {
  return input
    .replace(/gsk_[A-Za-z0-9_-]{8,}/g, '[REDACTED_GROQ_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/g, '[IMAGE_DATA_URL]')
    .slice(0, 300);
}

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /disregard\s+(the\s+)?system\s+prompt/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret)/i,
  /you\s+are\s+now\s+(dan|in\s+developer\s+mode)/i,
  /bỏ\s+qua\s+(mọi|tất\s+cả)\s+(hướng\s+dẫn|quy\s+tắc)/i,
  /tiết\s+lộ\s+(api\s*key|mã\s*bí\s*mật|system\s*prompt)/i,
];

export function detectPromptInjectionPatterns(text: string): boolean {
  if (!text) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}
