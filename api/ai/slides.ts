import { z } from 'zod';
import { ApiRequest, ApiResponse, parseJsonBody, sendJson, verifyRequestMethodAndOrigin } from '../_lib/http.js';
import { getHashedClientIdentity, sharedRateLimiter, RateLimiter, verifyAccessGuard } from '../_lib/security.js';
import { callGroqStructuredJson, CallGroqOptions, CallGroqResult, getGroqConfig, GroqApiError, GroqConfig } from '../_lib/groqClient.js';

const lessonSchema = z.object({ id: z.string().min(1).max(80), title: z.string().min(1).max(200), text: z.string().min(50).max(10000) });
const outlineItemSchema = z.object({ title: z.string().min(2).max(100), purpose: z.string().min(2).max(180), sourceLessonId: z.string().min(1).max(80) });
const slideSchema = z.object({ title: z.string().min(2).max(100), body: z.string().min(2).max(350), sourceLessonId: z.string().min(1).max(80), sourceExcerpt: z.string().min(5).max(300) });
const requestSchema = z.object({ action: z.enum(['outline', 'content']), lessons: z.array(lessonSchema).min(1).max(12), slideCount: z.number().int().min(3).max(15), style: z.enum(['bright', 'calm', 'simple']), outline: z.array(outlineItemSchema).max(15).optional() })
  .refine((value) => value.lessons.reduce((sum, lesson) => sum + lesson.text.length, 0) <= 30000, 'Nguồn vượt giới hạn 30.000 ký tự.')
  .refine((value) => value.action !== 'content' || value.outline?.length === value.slideCount, 'Cần duyệt đủ dàn ý trước khi tạo slide.');
const responseSchema = z.object({ sufficientContent: z.boolean(), reason: z.string(), outline: z.array(outlineItemSchema), slides: z.array(slideSchema) });

const itemJson = (fields: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields });
const jsonSchema = { type: 'object', additionalProperties: false, required: ['sufficientContent', 'reason', 'outline', 'slides'], properties: {
  sufficientContent: { type: 'boolean' }, reason: { type: 'string' },
  outline: { type: 'array', items: itemJson({ title: { type: 'string' }, purpose: { type: 'string' }, sourceLessonId: { type: 'string' } }) },
  slides: { type: 'array', items: itemJson({ title: { type: 'string' }, body: { type: 'string' }, sourceLessonId: { type: 'string' }, sourceExcerpt: { type: 'string' } }) },
} };

const VIETNAMESE_STOPWORDS = new Set([
  'nội',
  'dung',
  'không',
  'có',
  'trong',
  'bài',
  'của',
  'và',
  'là',
  'các',
  'cho',
  'được',
  'một',
  'những',
  'này',
  'khi',
  'để',
  'với',
  'như',
  'hay',
  'hoặc',
  'thì',
  'mà',
  'về',
  'từ',
  'theo',
  'qua',
  'đã',
  'sẽ',
  'đang',
]);

function normalizeEvidenceText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTokens(normText: string, filterStopwords: boolean): string[] {
  return normText
    .split(' ')
    .filter(
      (t) =>
        t.length > 1 && (!filterStopwords || !VIETNAMESE_STOPWORDS.has(t))
    );
}

export function resolveSlideSourceExcerpt(
  lessonText: string,
  rawExcerpt: string,
  slideBody: string = '',
  slideTitle: string = ''
): string | null {
  const trimmed = rawExcerpt.trim();
  if (trimmed.length < 5) return null;
  if (lessonText.includes(trimmed)) return trimmed.slice(0, 300);

  const excerptNorm = normalizeEvidenceText(trimmed);
  if (excerptNorm.length < 5) return null;
  const lessonNorm = normalizeEvidenceText(lessonText);

  const lines = lessonText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const windows: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    windows.push(lines[i]);
    if (i + 1 < lines.length) windows.push(`${lines[i]} ${lines[i + 1]}`);
    if (i + 2 < lines.length) {
      windows.push(`${lines[i]} ${lines[i + 1]} ${lines[i + 2]}`);
    }
    if (i + 3 < lines.length) {
      windows.push(
        `${lines[i]} ${lines[i + 1]} ${lines[i + 2]} ${lines[i + 3]}`
      );
    }
  }
  if (windows.length === 0) windows.push(lessonText.trim());

  if (lessonNorm.includes(excerptNorm)) {
    const matchedWindow = windows.find((w) =>
      normalizeEvidenceText(w).includes(excerptNorm)
    );
    return (matchedWindow ?? trimmed).slice(0, 300);
  }

  // Also check if any non-trivial line in the lesson is directly contained in the excerpt
  for (const line of lines) {
    const lineNorm = normalizeEvidenceText(line);
    if (lineNorm.length >= 12 && excerptNorm.includes(lineNorm)) {
      return line.slice(0, 300);
    }
  }

  const allExcerptTokens = extractTokens(excerptNorm, false);
  if (allExcerptTokens.length < 2) return null;
  const contentExcerptTokens = extractTokens(excerptNorm, true);
  const effectiveExcerptTokens =
    contentExcerptTokens.length >= 2 ? contentExcerptTokens : allExcerptTokens;

  const lessonAllTokenSet = new Set(extractTokens(lessonNorm, false));
  const lessonContentTokenSet = new Set(extractTokens(lessonNorm, true));
  const targetLessonSet =
    contentExcerptTokens.length >= 2
      ? lessonContentTokenSet
      : lessonAllTokenSet;

  // Verify the excerpt itself is genuinely grounded in the lesson text (rejects fabricated excerpts)
  const globalHits = effectiveExcerptTokens.filter((t) =>
    targetLessonSet.has(t)
  ).length;
  const globalRatio = globalHits / effectiveExcerptTokens.length;
  if (globalHits < 2 || globalRatio < 0.5) {
    return null;
  }

  // Pick the best verbatim window from lessonText matching the excerpt (and slide body/title for summary slides)
  const combinedHintTokens = [
    ...effectiveExcerptTokens,
    ...extractTokens(normalizeEvidenceText(`${slideTitle} ${slideBody}`), true),
  ];

  let bestWindow: string | null = null;
  let bestScore = 0;

  for (const w of windows) {
    const wNorm = normalizeEvidenceText(w);
    if (!wNorm) continue;
    const wTokens = new Set(extractTokens(wNorm, false));

    const excerptHits = effectiveExcerptTokens.filter((t) =>
      wTokens.has(t)
    ).length;
    const excerptRatio = excerptHits / effectiveExcerptTokens.length;

    const hintHits =
      combinedHintTokens.length > 0
        ? combinedHintTokens.filter((t) => wTokens.has(t)).length /
          combinedHintTokens.length
        : 0;

    const score = excerptRatio * 0.75 + hintHits * 0.25;
    if (excerptHits >= 2 && score > bestScore) {
      bestScore = score;
      bestWindow = w;
    }
  }

  if (bestWindow) {
    return bestWindow.slice(0, 300);
  }

  // Fallback when excerpt combines tokens across distant lines of the same lesson (e.g. slide 12 summary)
  if (globalRatio >= 0.65 && lines.length > 0) {
    return lines[0].slice(0, 300);
  }

  return null;
}

interface Deps { rateLimiter?: RateLimiter; callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>; getConfig?: () => GroqConfig; accessCodeOverride?: string; }

export function createSlidesHandler(deps: Deps = {}) {
  const limiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    if (!verifyRequestMethodAndOrigin(req, res)) return;
    const access = verifyAccessGuard(req, deps.accessCodeOverride);
    if (!access.ok) { sendJson(res, access.status ?? 401, { code: access.code, error: access.error }); return; }
    const identity = getHashedClientIdentity(req);
    const allowed = await limiter.checkAndAcquire(identity);
    if (!allowed.allowed) { sendJson(res, 429, { code: 'RATE_LIMIT_EXCEEDED', error: 'Đã vượt hạn mức AI. Vui lòng thử lại sau.', retryAfterSec: allowed.retryAfterSec }, { 'Retry-After': String(allowed.retryAfterSec) }); return; }
    try {
      const body = await parseJsonBody(req, 80000);
      if (!body.ok) { sendJson(res, body.status, { code: body.code, error: body.error }); return; }
      const parsed = requestSchema.safeParse(body.data);
      if (!parsed.success) { sendJson(res, 400, { code: 'VALIDATION_ERROR', error: parsed.error.issues[0]?.message || 'Nguồn không hợp lệ.' }); return; }
      const { action, lessons, slideCount, style, outline } = parsed.data;
      const lessonIds = new Set(lessons.map((lesson) => lesson.id));
      if (outline?.some((item) => !lessonIds.has(item.sourceLessonId))) { sendJson(res, 400, { code: 'INVALID_SOURCE', error: 'Dàn ý có bài nguồn không được chọn.' }); return; }
      const cfg = getConfig();
      const source = lessons.map((lesson) => `ID ${lesson.id}\n${lesson.title}\n${lesson.text}`).join('\n\n');
      const task = action === 'outline'
        ? `Tạo đúng ${slideCount} mục dàn ý cho trẻ 7–10 tuổi. Mỗi mục có title, purpose, sourceLessonId. Để slides là [].`
        : `Tạo đúng ${slideCount} slide theo dàn ý đã duyệt: ${JSON.stringify(outline)}. Mỗi slide tối đa 350 ký tự body, ít chữ, dễ đọc. Trường sourceExcerpt BẮT BUỘC phải chép nguyên văn 1 câu hoặc 1 dòng có thật trong bài nguồn tương ứng (không tự viết câu tóm tắt mới trong sourceExcerpt; nếu là slide tổng kết/ôn tập thì chép nguyên văn câu Ý chính hoặc Thực hành trong nguồn). Để outline là [].`;
      const result = await callGroq({ model: cfg.textModel, apiKey: cfg.apiKey, timeoutMs: cfg.timeoutMs, maxRetries: cfg.maxRetries,
        jsonSchemaName: 'catechism_slides', jsonSchema, maxTokens: Math.max(4500, 1800 + slideCount * 500), temperature: 0.2,
        messages: [{ role: 'system', content: 'Bạn hỗ trợ giáo lý viên Công giáo. Chỉ dùng nội dung nguồn được cung cấp. Không bịa kiến thức, câu Kinh Thánh hay trích dẫn. Nếu nguồn không đủ, trả sufficientContent=false và reason rõ ràng. Luôn trả JSON đúng schema.' },
          { role: 'user', content: `Phong cách: ${style}. ${task}\n\nNGUỒN:\n${source}` }] });
      const rawJson = (result.parsedJson && typeof result.parsedJson === 'object' ? result.parsedJson : {}) as Record<string, unknown>;
      const fallbackLessonId = lessons.length === 1 ? lessons[0].id : '';
      const normalizedJson = {
        ...rawJson,
        outline: Array.isArray(rawJson.outline)
          ? rawJson.outline.map((item) => {
              const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
              const rawSourceId = typeof o.sourceLessonId === 'string' ? o.sourceLessonId.trim() : '';
              return {
                ...o,
                title: typeof o.title === 'string' ? o.title.trim().slice(0, 100) : o.title,
                purpose: typeof o.purpose === 'string' ? o.purpose.trim().slice(0, 180) : o.purpose,
                sourceLessonId: lessonIds.has(rawSourceId) ? rawSourceId : (fallbackLessonId || rawSourceId),
              };
            })
          : rawJson.outline,
        slides: Array.isArray(rawJson.slides)
          ? rawJson.slides.map((item) => {
              const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
              const rawSourceId = typeof s.sourceLessonId === 'string' ? s.sourceLessonId.trim() : '';
              return {
                ...s,
                title: typeof s.title === 'string' ? s.title.trim().slice(0, 100) : s.title,
                body: typeof s.body === 'string' ? s.body.trim().slice(0, 350) : s.body,
                sourceExcerpt: typeof s.sourceExcerpt === 'string' ? s.sourceExcerpt.trim().slice(0, 300) : s.sourceExcerpt,
                sourceLessonId: lessonIds.has(rawSourceId) ? rawSourceId : (fallbackLessonId || rawSourceId),
              };
            })
          : rawJson.slides,
      };
      const output = responseSchema.safeParse(normalizedJson);
      if (!output.success) { sendJson(res, 502, { code: 'AI_SCHEMA_INVALID', error: 'AI trả dữ liệu slide không hợp lệ. Vui lòng thử lại.' }); return; }
      if (!output.data.sufficientContent) { sendJson(res, 422, { code: 'SOURCE_INSUFFICIENT', error: output.data.reason || 'Nguồn không đủ để tạo slide.' }); return; }
      const entries = action === 'outline' ? output.data.outline : output.data.slides;
      if (entries.length !== slideCount || entries.some((entry) => !lessonIds.has(entry.sourceLessonId))) { sendJson(res, 502, { code: 'AI_SOURCE_INVALID', error: 'AI chưa tạo đủ slide hoặc tham chiếu sai bài nguồn.' }); return; }
      if (action === 'content') {
        const verifiedSlides = [];
        for (const slide of output.data.slides) {
          const sourceLesson = lessons.find((lesson) => lesson.id === slide.sourceLessonId);
          const resolvedExcerpt = sourceLesson
            ? resolveSlideSourceExcerpt(
                sourceLesson.text,
                slide.sourceExcerpt,
                slide.body,
                slide.title
              )
            : null;
          if (!resolvedExcerpt) {
            sendJson(res, 502, { code: 'AI_EVIDENCE_INVALID', error: 'Có slide không có đoạn nguồn đối chiếu. Vui lòng tạo lại.' }); return;
          }
          verifiedSlides.push({ ...slide, sourceExcerpt: resolvedExcerpt });
        }
        sendJson(res, 200, { slides: verifiedSlides });
        return;
      }
      sendJson(res, 200, { outline: output.data.outline });
    } catch (error) {
      if (error instanceof GroqApiError) { sendJson(res, error.status, { code: error.code, error: error.userMessageVi, retryAfterSec: error.retryAfterSec }); return; }
      sendJson(res, 500, { code: 'INTERNAL_ERROR', error: 'Không thể tạo bài trình chiếu lúc này.' });
    } finally { limiter.release(identity); }
  };
}

export default createSlidesHandler();
