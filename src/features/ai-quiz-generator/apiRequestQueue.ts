export interface RetryableErrorLike {
  status?: number;
  retryAfterSec?: number;
}

export interface ApiQueueOptions {
  maxConcurrency?: number;
  minIntervalMs?: number;
  maxRateLimitRetries?: number;
  sleepFn?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

export async function sleepWithAbortSignal(
  ms: number,
  signal?: AbortSignal
): Promise<void> {
  if (signal?.aborted) {
    const abortErr = new Error('Đã hủy yêu cầu theo thao tác người dùng.');
    abortErr.name = 'AbortError';
    throw abortErr;
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const abortErr = new Error('Đã hủy yêu cầu theo thao tác người dùng.');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class ApiRequestQueue {
  private readonly maxConcurrency: number;
  private readonly minIntervalMs: number;
  private readonly maxRateLimitRetries: number;
  private readonly sleepFn: (ms: number, signal?: AbortSignal) => Promise<void>;

  private activeCount = 0;
  private lastStartTimestamp = 0;
  private waitQueue: Array<() => void> = [];

  public requestCount = 0;
  public errorCount = 0;
  public retryCount = 0;

  constructor(options: ApiQueueOptions = {}) {
    this.maxConcurrency = Math.max(1, options.maxConcurrency ?? 1);
    this.minIntervalMs = Math.max(0, options.minIntervalMs ?? 350);
    this.maxRateLimitRetries = Math.max(0, options.maxRateLimitRetries ?? 2);
    this.sleepFn = options.sleepFn ?? sleepWithAbortSignal;
  }

  private async acquireSlot(signal?: AbortSignal): Promise<void> {
    if (this.activeCount >= this.maxConcurrency) {
      await new Promise<void>((resolve, reject) => {
        if (signal?.aborted) {
          const abortErr = new Error('Đã hủy yêu cầu theo thao tác người dùng.');
          abortErr.name = 'AbortError';
          reject(abortErr);
          return;
        }
        const onAbort = () => {
          this.waitQueue = this.waitQueue.filter((fn) => fn !== releaseWait);
          const abortErr = new Error('Đã hủy yêu cầu theo thao tác người dùng.');
          abortErr.name = 'AbortError';
          reject(abortErr);
        };
        const releaseWait = () => {
          signal?.removeEventListener('abort', onAbort);
          resolve();
        };
        signal?.addEventListener('abort', onAbort, { once: true });
        this.waitQueue.push(releaseWait);
      });
    }

    this.activeCount++;
    const elapsed = Date.now() - this.lastStartTimestamp;
    if (this.minIntervalMs > 0 && elapsed < this.minIntervalMs) {
      await this.sleepFn(this.minIntervalMs - elapsed, signal);
    }
    this.lastStartTimestamp = Date.now();
  }

  private releaseSlot(): void {
    this.activeCount = Math.max(0, this.activeCount - 1);
    const next = this.waitQueue.shift();
    if (next) next();
  }

  async enqueue<T>(
    task: () => Promise<T>,
    options?: {
      signal?: AbortSignal;
      onRateLimitWait?: (waitSec: number, attempt: number) => void;
    }
  ): Promise<T> {
    await this.acquireSlot(options?.signal);
    try {
      for (let attempt = 0; attempt <= this.maxRateLimitRetries; attempt++) {
        this.requestCount++;
        try {
          return await task();
        } catch (err) {
          const errLike = err as RetryableErrorLike;
          if (
            errLike?.status === 429 &&
            attempt < this.maxRateLimitRetries
          ) {
            this.retryCount++;
            const waitSec = Math.min(
              Math.max(4, errLike.retryAfterSec ?? 12),
              25
            );
            options?.onRateLimitWait?.(waitSec, attempt + 1);
            await this.sleepFn(waitSec * 1000, options?.signal);
            continue;
          }
          this.errorCount++;
          throw err;
        }
      }
      throw new Error('Vượt quá số lần thử lại tối đa.');
    } finally {
      this.releaseSlot();
    }
  }
}
