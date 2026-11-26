import { z } from 'zod';
import { ApiRequest, ApiResponse, parseJsonBody, sendJson, verifyRequestMethodAndOrigin } from '../_lib/http.js';
import { getHashedClientIdentity, RateLimiter, sharedRateLimiter, verifyAccessGuard } from '../_lib/security.js';
import { callGroqStructuredJson, CallGroqOptions, CallGroqResult, getGroqConfig, GroqApiError, GroqConfig } from '../_lib/groqClient.js';

const requestSchema = z.object({
  lesson: z.object({ id: z.string().min(1).max(80), title: z.string().min(2).max(200), text: z.string().min(80).max(12000) }),
  sceneCount: z.number().int().min(3).max(8),
  style: z.enum(['bright', 'calm', 'simple']),
});
const sceneSchema = z.object({
  title: z.string().min(2).max(80), narration: z.string().min(10).max(600),
  caption: z.string().min(2).max(150), visualPrompt: z.string().min(5).max(300),
  sourceExcerpt: z.string().min(5).max(300),
});
const jsonSchema = {
  type: 'object', additionalProperties: false, required: ['scenes'],
  properties: { scenes: { type: 'array', items: {
    type: 'object', additionalProperties: false,
    required: ['title', 'narration', 'caption', 'visualPrompt', 'sourceExcerpt'],
    properties: {
      title: { type: 'string' }, narration: { type: 'string' }, caption: { type: 'string' },
      visualPrompt: { type: 'string' }, sourceExcerpt: { type: 'string' },
    },
  } } },
};
function normalize(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function sourceLine(text: string, index: number): string {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter((line) => line.length >= 20);
  return (lines[index % Math.max(1, lines.length)] ?? text.trim()).slice(0, 300);
}
interface Deps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  accessCodeOverride?: string;
}
export function createVideoScriptHandler(deps: Deps = {}) {
  const limiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    if (!verifyRequestMethodAndOrigin(req, res)) return;
    const access = verifyAccessGuard(req, deps.accessCodeOverride);
    if (!access.ok) { sendJson(res, access.status ?? 401, { code: access.code, error: access.error }); return; }
    const identity = getHashedClientIdentity(req);
    const allowed = await limiter.checkAndAcquire(identity);
    if (!allowed.allowed) { sendJson(res, 429, { code: 'RATE_LIMIT_EXCEEDED', error: 'Đã vượt hạn mức AI. Vui lòng thử lại sau.', retryAfterSec: allowed.retryAfterSec }); return; }
    try {
      const body = await parseJsonBody(req, 18000);
      if (!body.ok) { sendJson(res, body.status, { code: body.code, error: body.error }); return; }
      const parsed = requestSchema.safeParse(body.data);
      if (!parsed.success) { sendJson(res, 400, { code: 'VALIDATION_ERROR', error: parsed.error.issues[0]?.message || 'Bài nguồn không hợp lệ.' }); return; }
      const { lesson, sceneCount, style } = parsed.data;
      const cfg = getConfig();
      const result = await callGroq({
        model: cfg.textModel, apiKey: cfg.apiKey, timeoutMs: cfg.timeoutMs,
        maxRetries: cfg.maxRetries, jsonSchemaName: 'catechism_video_story',
        jsonSchema, maxTokens: Math.max(4000, sceneCount * 650), temperature: 0.25,
        messages: [
          { role: 'system', content: 'Bạn là biên kịch video giáo lý Công giáo cho thiếu nhi. Chỉ sử dụng bài nguồn. Viết tiếng Việt tự nhiên, chính xác, dễ nghe. Không thêm phép lạ, nhân vật, lời Kinh Thánh hay chi tiết lịch sử không có trong nguồn. Trả JSON đúng schema.' },
          { role: 'user', content: `Viết đúng ${sceneCount} cảnh cho video kể và giải thích bài học, phong cách ${style}. Mỗi cảnh có lời kể 1–3 câu, phụ đề ngắn, mô tả hình minh họa dạng truyện tranh Công giáo phù hợp trẻ em và sourceExcerpt chép nguyên văn một dòng nguồn. Cảnh đầu giới thiệu, cảnh giữa giải thích, cảnh cuối ghi nhớ và thực hành. Tránh lặp ý.\nBÀI NGUỒN ID ${lesson.id}: ${lesson.title}\n${lesson.text}` },
        ],
      });
      const raw = (result.parsedJson && typeof result.parsedJson === 'object' ? result.parsedJson : {}) as Record<string, unknown>;
      const items = Array.isArray(raw.scenes) ? raw.scenes : [];
      const scenes = Array.from({ length: sceneCount }, (_, index) => {
        const parsedScene = sceneSchema.safeParse(items[index]);
        const fallback = sourceLine(lesson.text, index);
        if (!parsedScene.success) return {
          title: index === 0 ? lesson.title : `Cảnh ${index + 1}`,
          narration: fallback, caption: fallback.slice(0, 120),
          visualPrompt: `Tranh minh họa thiếu nhi về ${lesson.title}`,
          sourceExcerpt: fallback, needsReview: true,
        };
        const scene = parsedScene.data;
        const evidence = normalize(scene.sourceExcerpt);
        if (evidence.length < 5 || !normalize(lesson.text).includes(evidence)) return {
          ...scene, narration: fallback, caption: fallback.slice(0, 120),
          visualPrompt: `Tranh minh họa thiếu nhi về ${lesson.title}`,
          sourceExcerpt: fallback, needsReview: true,
        };
        return { ...scene, needsReview: false };
      });
      sendJson(res, 200, { scenes });
    } catch (error) {
      if (error instanceof GroqApiError) { sendJson(res, error.status, { code: error.code, error: error.userMessageVi }); return; }
      sendJson(res, 500, { code: 'INTERNAL_ERROR', error: 'Không tạo được kịch bản video lúc này.' });
    } finally { limiter.release(identity); }
  };
}
export default createVideoScriptHandler();
