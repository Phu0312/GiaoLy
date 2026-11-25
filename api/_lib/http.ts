import { URL } from 'node:url';

export interface ApiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: {
    remoteAddress?: string | undefined;
  };
  on?: (event: string, listener: (...args: any[]) => void) => void;
  destroy?: () => void;
}

export interface ApiResponse {
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  writeHead?: (status: number, headers?: Record<string, string>) => void;
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
  end?: (chunk?: string) => void;
}

export function getHeader(req: ApiRequest, name: string): string | undefined {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (k.toLowerCase() === lower) {
      if (Array.isArray(v)) return v[0];
      return v;
    }
  }
  return undefined;
}

export function sendJson(
  res: ApiResponse,
  status: number,
  body: unknown,
  extraHeaders: Record<string, string> = {}
): void {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    ...extraHeaders,
  };

  if (typeof res.setHeader === 'function') {
    for (const [key, val] of Object.entries(headers)) {
      res.setHeader(key, val);
    }
  }

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const target = res.status(status);
    if (target && typeof target.json === 'function') {
      target.json(body);
    } else {
      res.json(body);
    }
    return;
  }

  if (typeof res.writeHead === 'function') {
    res.writeHead(status, headers);
  } else {
    res.statusCode = status;
  }

  if (typeof res.end === 'function') {
    res.end(JSON.stringify(body));
  }
}

export type ParseBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; code: string; error: string };

export async function parseJsonBody(
  req: ApiRequest,
  maxBytes: number
): Promise<ParseBodyResult> {
  const contentLengthHeader = getHeader(req, 'content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép.',
      };
    }
  }

  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép.',
        };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Định dạng JSON không hợp lệ.',
        };
      }
    }

    if (typeof req.body === 'object' && req.body !== null) {
      const approxBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (approxBytes > maxBytes) {
        return {
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép.',
        };
      }
      return { ok: true, data: req.body };
    }
  }

  if (typeof req.on !== 'function') {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_BODY',
      error: 'Thiếu dữ liệu yêu cầu.',
    };
  }

  return new Promise<ParseBodyResult>((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    req.on!('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        settled = true;
        resolve({
          ok: false,
          status: 413,
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Dữ liệu gửi lên vượt quá dung lượng cho phép.',
        });
        return;
      }
      chunks.push(buf);
    });

    req.on!('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({
          ok: false,
          status: 400,
          code: 'EMPTY_BODY',
          error: 'Thiếu dữ liệu yêu cầu.',
        });
        return;
      }
      try {
        resolve({ ok: true, data: JSON.parse(raw) });
      } catch {
        resolve({
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Định dạng JSON không hợp lệ.',
        });
      }
    });

    req.on!('error', () => {
      if (settled) return;
      settled = true;
      resolve({
        ok: false,
        status: 400,
        code: 'STREAM_ERROR',
        error: 'Không thể đọc dữ liệu yêu cầu.',
      });
    });
  });
}

export function verifyRequestMethodAndOrigin(
  req: ApiRequest,
  res: ApiResponse
): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'POST') {
    sendJson(
      res,
      405,
      {
        code: 'METHOD_NOT_ALLOWED',
        error: 'Chỉ hỗ trợ phương thức POST.',
      },
      { Allow: 'POST' }
    );
    return false;
  }

  const origin = getHeader(req, 'origin')?.trim();
  const host = (
    getHeader(req, 'x-forwarded-host') ||
    getHeader(req, 'host') ||
    ''
  )
    .trim()
    .toLowerCase();
  const secFetchSite = getHeader(req, 'sec-fetch-site')?.trim().toLowerCase();

  const allowedOriginsEnv = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (origin) {
    let originHost = '';
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      sendJson(res, 403, {
        code: 'FORBIDDEN_ORIGIN',
        error: 'Nguồn gửi yêu cầu không hợp lệ.',
      });
      return false;
    }

    const sameOrigin = Boolean(host && originHost === host);
    const explicitlyAllowed =
      allowedOriginsEnv.includes(origin.toLowerCase()) ||
      allowedOriginsEnv.includes(originHost);

    if (!sameOrigin && !explicitlyAllowed) {
      sendJson(res, 403, {
        code: 'FORBIDDEN_ORIGIN',
        error: 'Yêu cầu từ nguồn ngoài không được phép.',
      });
      return false;
    }
  } else if (secFetchSite === 'cross-site' && allowedOriginsEnv.length === 0) {
    sendJson(res, 403, {
      code: 'FORBIDDEN_ORIGIN',
      error: 'Yêu cầu chéo nguồn không được phép.',
    });
    return false;
  }

  return true;
}
