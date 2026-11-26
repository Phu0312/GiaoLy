import { z } from 'zod';
import {
  ApiRequest,
  ApiResponse,
  parseJsonBody,
  sendJson,
  verifyRequestMethodAndOrigin,
} from '../_lib/http.js';
import {
  getHashedClientIdentity,
  sharedRateLimiter,
  RateLimiter,
  verifyAccessGuard,
} from '../_lib/security.js';
import {
  callGroqStructuredJson,
  CallGroqOptions,
  CallGroqResult,
  getGroqConfig,
  GroqApiError,
  GroqConfig,
} from '../_lib/groqClient.js';

const LAYOUT_IDS = [
  'title',
  'scripture',
  'key-points',
  'qa',
  'illustration',
  'summary',
] as const;

const lessonSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  text: z.string().min(50).max(10000),
});
const outlineItemSchema = z.object({
  title: z.string().min(2).max(100),
  purpose: z.string().min(2).max(180),
  sourceLessonId: z.string().min(1).max(80),
});
const slideSchema = z.object({
  title: z.string().min(2).max(100),
  body: z.string().min(2).max(350),
  layout: z.enum(LAYOUT_IDS).optional(),
  sourceLessonId: z.string().min(1).max(80),
  sourceExcerpt: z.string().min(5).max(300),
  generatedFromSource: z.boolean().optional(),
});
const requestSchema = z
  .object({
    action: z.enum(['outline', 'content', 'repair']),
    lessons: z.array(lessonSchema).min(1).max(12),
    slideCount: z.number().int().min(1).max(15),
    style: z.enum(['bright', 'calm', 'simple']),
    template: z
      .enum(['little-angel', 'bible-storybook', 'advent', 'easter', 'good-shepherd', 'creation', 'stained-glass', 'modern-classroom'])
      .optional(),
    outline: z.array(outlineItemSchema).max(15).optional(),
    targetIndex: z.number().int().min(0).max(14).optional(),
    audienceAge: z.enum(['7-10', '11-13', '14-17']).optional(),
    durationMinutes: z.number().int().min(10).max(120).optional(),
    teachingFocus: z.enum(['balanced', 'scripture', 'catechism', 'practice']).optional(),
  })
  .refine(
    (value) => value.action === 'repair' || value.slideCount >= 3,
    'Cần ít nhất 3 slide cho bài trình chiếu mới.'
  )
  .refine(
    (value) =>
      value.lessons.reduce((sum, lesson) => sum + lesson.text.length, 0) <=
      30000,
    'Nguồn vượt giới hạn 30.000 ký tự.'
  )
  .refine(
    (value) =>
      value.action === 'outline' || value.outline?.length === value.slideCount,
    'Cần duyệt đủ dàn ý trước khi tạo slide.'
  )
  .refine(
    (value) => value.action !== 'repair' || (value.targetIndex !== undefined && value.targetIndex < value.slideCount),
    'Cần chọn slide hợp lệ để tạo lại.'
  );

const responseSchema = z.object({
  sufficientContent: z.boolean(),
  reason: z.string(),
  outline: z.array(outlineItemSchema),
  slides: z.array(slideSchema),
});

const itemJson = (fields: Record<string, unknown>) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(fields),
  properties: fields,
});

const jsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['sufficientContent', 'reason', 'outline', 'slides'],
  properties: {
    sufficientContent: { type: 'boolean' },
    reason: { type: 'string' },
    outline: {
      type: 'array',
      items: itemJson({
        title: { type: 'string' },
        purpose: { type: 'string' },
        sourceLessonId: { type: 'string' },
      }),
    },
    slides: {
      type: 'array',
      items: itemJson({
        title: { type: 'string' },
        body: { type: 'string' },
        layout: { type: 'string', enum: [...LAYOUT_IDS] },
        sourceLessonId: { type: 'string' },
        sourceExcerpt: { type: 'string' },
      }),
    },
  },
};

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

  const globalHits = effectiveExcerptTokens.filter((t) =>
    targetLessonSet.has(t)
  ).length;
  const globalRatio = globalHits / effectiveExcerptTokens.length;
  if (globalHits < 2 || globalRatio < 0.5) {
    return null;
  }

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

  if (globalRatio >= 0.65 && lines.length > 0) {
    return lines[0].slice(0, 300);
  }

  return null;
}

/** Pick a real, short passage when the model paraphrases its evidence field. */
export function findRelevantSourcePassage(
  lessonText: string,
  hints: string
): string | null {
  const hintTokens = new Set(
    extractTokens(normalizeEvidenceText(hints), true).filter((token) => token.length >= 3)
  );
  if (!hintTokens.size) return null;
  const lines = lessonText.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  let best: string | null = null;
  let bestHits = 0;
  for (const line of lines) {
    const lineTokens = new Set(extractTokens(normalizeEvidenceText(line), true));
    const hits = [...hintTokens].filter((token) => lineTokens.has(token)).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = line;
    }
  }
  return bestHits >= 1 ? best!.slice(0, 300) : null;
}

function sourcePassageForIndex(text: string, index: number): string {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter((line) => line.length >= 20);
  const passages = lines.length ? lines : [text.trim()];
  return passages[index % passages.length].slice(0, 300);
}

interface Deps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  accessCodeOverride?: string;
}

export function createSlidesHandler(deps: Deps = {}) {
  const limiter = deps.rateLimiter ?? sharedRateLimiter;
  const callGroq = deps.callGroq ?? callGroqStructuredJson;
  const getConfig = deps.getConfig ?? getGroqConfig;
  return async (req: ApiRequest, res: ApiResponse): Promise<void> => {
    if (!verifyRequestMethodAndOrigin(req, res)) return;
    const access = verifyAccessGuard(req, deps.accessCodeOverride);
    if (!access.ok) {
      sendJson(res, access.status ?? 401, {
        code: access.code,
        error: access.error,
      });
      return;
    }
    const identity = getHashedClientIdentity(req);
    const allowed = await limiter.checkAndAcquire(identity);
    if (!allowed.allowed) {
      sendJson(
        res,
        429,
        {
          code: 'RATE_LIMIT_EXCEEDED',
          error: 'Đã vượt hạn mức AI. Vui lòng thử lại sau.',
          retryAfterSec: allowed.retryAfterSec,
        },
        { 'Retry-After': String(allowed.retryAfterSec) }
      );
      return;
    }
    try {
      const body = await parseJsonBody(req, 80000);
      if (!body.ok) {
        sendJson(res, body.status, { code: body.code, error: body.error });
        return;
      }
      const parsed = requestSchema.safeParse(body.data);
      if (!parsed.success) {
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error: parsed.error.issues[0]?.message || 'Nguồn không hợp lệ.',
        });
        return;
      }
      const { action, lessons, slideCount, style, template, outline, targetIndex, audienceAge, durationMinutes, teachingFocus } =
        parsed.data;
      const lessonIds = new Set(lessons.map((lesson) => lesson.id));
      if (outline?.some((item) => !lessonIds.has(item.sourceLessonId))) {
        sendJson(res, 400, {
          code: 'INVALID_SOURCE',
          error: 'Dàn ý có bài nguồn không được chọn.',
        });
        return;
      }
      const cfg = getConfig();
      const source = lessons
        .map((lesson) => `ID ${lesson.id}\n${lesson.title}\n${lesson.text}`)
        .join('\n\n');
      const focusName = {
        balanced: 'cân bằng Lời Chúa, giáo lý và thực hành',
        scripture: 'đọc hiểu và suy niệm Lời Chúa',
        catechism: 'hỏi đáp và ghi nhớ giáo lý',
        practice: 'tình huống thực tế và thực hành sống đạo',
      }[teachingFocus ?? 'balanced'];
      const teachingBrief = `Độ tuổi ${audienceAge ?? '7-10'}; thời lượng ${durationMinutes ?? 30} phút; trọng tâm ${focusName}. Dùng câu ngắn, ví dụ và hoạt động phù hợp nhóm tuổi.`;
      const task =
        action === 'outline'
          ? `Tạo đúng ${slideCount} mục dàn ý (${teachingBrief}). Mở đầu, đi qua Lời Chúa / Ý chính / Hỏi đáp và kết thúc bằng thực hành. Mỗi mục có title, purpose, sourceLessonId. Để slides là [].`
          : `${action === 'repair' ? `Chỉ tạo lại MỘT slide, mục số ${targetIndex! + 1}: ${JSON.stringify(outline![targetIndex!])}. Trả đúng một phần tử trong slides.` : `Tạo đúng ${slideCount} slide theo dàn ý đã duyệt: ${JSON.stringify(outline)}.`} ${teachingBrief} Mỗi slide tối đa 240 ký tự body. Chọn layout phù hợp trong 6 loại: title, scripture, key-points, qa, illustration, summary. Với qa ghi rõ "H. ...\\nT. ...". sourceExcerpt phải chép nguyên văn một câu hoặc dòng trong bài nguồn tương ứng. Để outline là [].`;
      const result = await callGroq({
        model: cfg.textModel,
        apiKey: cfg.apiKey,
        timeoutMs: cfg.timeoutMs,
        maxRetries: cfg.maxRetries,
        jsonSchemaName: 'catechism_slides',
        jsonSchema,
        maxTokens: action === 'repair' ? 2500 : Math.max(4500, 1800 + slideCount * 520),
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'Bạn hỗ trợ giáo lý viên Công giáo thiết kế bài trình chiếu chuyên nghiệp cho thiếu nhi. Chỉ dùng nội dung nguồn được cung cấp. Không bịa kiến thức, câu Kinh Thánh hay trích dẫn. Nếu nguồn không đủ, trả sufficientContent=false và reason rõ ràng. Luôn trả JSON đúng schema.',
          },
          {
            role: 'user',
            content: `Mẫu thiết kế: ${template || style}. ${task}\n\nNGUỒN:\n${source}`,
          },
        ],
      });
      const rawJson = (
        result.parsedJson && typeof result.parsedJson === 'object'
          ? result.parsedJson
          : {}
      ) as Record<string, unknown>;
      const fallbackLessonId = lessons.length === 1 ? lessons[0].id : '';
      const normalizedJson = {
        ...rawJson,
        outline: Array.isArray(rawJson.outline)
          ? rawJson.outline.map((item) => {
              const o = (
                item && typeof item === 'object' ? item : {}
              ) as Record<string, unknown>;
              const rawSourceId =
                typeof o.sourceLessonId === 'string'
                  ? o.sourceLessonId.trim()
                  : '';
              return {
                ...o,
                title:
                  typeof o.title === 'string'
                    ? o.title.trim().slice(0, 100)
                    : o.title,
                purpose:
                  typeof o.purpose === 'string'
                    ? o.purpose.trim().slice(0, 180)
                    : o.purpose,
                sourceLessonId: lessonIds.has(rawSourceId)
                  ? rawSourceId
                  : fallbackLessonId || rawSourceId,
              };
            })
          : [],
        slides: Array.isArray(rawJson.slides)
          ? rawJson.slides.map((item, index) => {
              const s = (
                item && typeof item === 'object' ? item : {}
              ) as Record<string, unknown>;
              const sourceIndex = action === 'repair' ? targetIndex! : index;
              const expectedSource = lessons.find((lesson) => lesson.id === outline?.[sourceIndex]?.sourceLessonId)
                ?? lessons[index % lessons.length];
              const sourceFallback = sourcePassageForIndex(expectedSource.text, sourceIndex);
              const usedSourceFallback = typeof s.body !== 'string' || s.body.trim().length < 2 ||
                typeof s.sourceExcerpt !== 'string' || s.sourceExcerpt.trim().length < 5;
              const rawSourceId =
                typeof s.sourceLessonId === 'string'
                  ? s.sourceLessonId.trim()
                  : '';
              const rawLayout =
                typeof s.layout === 'string' ? s.layout.trim() : undefined;
              const validLayout = LAYOUT_IDS.includes(
                rawLayout as (typeof LAYOUT_IDS)[number]
              )
                ? rawLayout
                : undefined;
              return {
                ...s,
                title:
                  typeof s.title === 'string' && s.title.trim().length >= 2
                    ? s.title.trim().slice(0, 100)
                    : outline?.[sourceIndex]?.title ?? expectedSource.title,
                body:
                  typeof s.body === 'string' && s.body.trim().length >= 2
                    ? s.body.trim().slice(0, 350)
                    : sourceFallback,
                ...(validLayout ? { layout: validLayout } : {}),
                sourceExcerpt:
                  typeof s.sourceExcerpt === 'string' && s.sourceExcerpt.trim().length >= 5
                    ? s.sourceExcerpt.trim().slice(0, 300)
                    : sourceFallback,
                sourceLessonId: lessonIds.has(rawSourceId)
                  ? rawSourceId
                  : fallbackLessonId || rawSourceId,
                generatedFromSource: usedSourceFallback,
              };
            })
          : [],
      };
      const output = responseSchema.safeParse(normalizedJson);
      if (!output.success) {
        sendJson(res, 502, {
          code: 'AI_SCHEMA_INVALID',
          error: 'AI trả dữ liệu slide không hợp lệ. Vui lòng thử lại.',
        });
        return;
      }
      if (!output.data.sufficientContent) {
        sendJson(res, 422, {
          code: 'SOURCE_INSUFFICIENT',
          error: output.data.reason || 'Nguồn không đủ để tạo slide.',
        });
        return;
      }
      if (action === 'outline') {
        const completedOutline = Array.from({ length: slideCount }, (_, index) => {
          const aiItem = output.data.outline[index];
          const sourceLesson = lessons.find((lesson) => lesson.id === aiItem?.sourceLessonId)
            ?? lessons[index % lessons.length];
          return {
            title: aiItem?.title ?? (index === 0 ? sourceLesson.title : `Khám phá bài học ${index + 1}`),
            purpose: aiItem?.purpose ?? 'Giúp thiếu nhi tìm hiểu nội dung bài học.',
            sourceLessonId: sourceLesson.id,
          };
        });
        sendJson(res, 200, { outline: completedOutline });
        return;
      }
      if (action === 'content' || action === 'repair') {
        const verifiedSlides = [];
        const indices = action === 'repair' ? [targetIndex!] : Array.from({ length: slideCount }, (_, index) => index);
        for (const index of indices) {
          const slide = output.data.slides[action === 'repair' ? 0 : index];
          const outlineItem = outline![index];
          const sourceLesson = lessons.find((lesson) => lesson.id === outlineItem.sourceLessonId)!;
          const safePassage = sourcePassageForIndex(sourceLesson.text, index);
          if (!slide) {
            if (action === 'repair') {
              sendJson(res, 502, { code: 'AI_REPAIR_EMPTY', error: 'AI chưa tạo lại được slide này. Vui lòng thử lần nữa.' });
              return;
            }
            verifiedSlides.push({
              title: outlineItem.title,
              body: safePassage,
              layout: index === 0 ? 'title' : index === slideCount - 1 ? 'summary' : 'key-points',
              sourceLessonId: sourceLesson.id,
              sourceExcerpt: safePassage,
              generatedFromSource: true,
            });
            continue;
          }
          if (action === 'repair' && slide.generatedFromSource) {
            sendJson(res, 502, { code: 'AI_REPAIR_INVALID', error: 'AI chưa tạo lại đủ nội dung và câu nguồn cho slide này.' });
            return;
          }
          const matchingOutline = outlineItem;
          const resolvedExcerpt = sourceLesson
            ? resolveSlideSourceExcerpt(
                sourceLesson.text,
                slide.sourceExcerpt,
                slide.body,
                slide.title
              ) ??
              // Fallback: nếu đoạn trích AI chép chưa khớp, đối chiếu nội dung slide với bài nguồn
              resolveSlideSourceExcerpt(
                sourceLesson.text,
                slide.body,
                slide.body,
                slide.title
              ) ?? findRelevantSourcePassage(
                sourceLesson.text,
                `${slide.sourceExcerpt} ${slide.title} ${slide.body} ${matchingOutline?.purpose ?? ''}`
              )
            : null;
          if (!resolvedExcerpt) {
            if (action === 'repair') {
              sendJson(res, 502, { code: 'AI_EVIDENCE_INVALID', error: 'Slide tạo lại chưa khớp bài nguồn. Vui lòng thử lần nữa.' });
              return;
            }
            verifiedSlides.push({
              title: outlineItem.title,
              body: safePassage,
              layout: slide.layout ?? 'key-points',
              sourceLessonId: sourceLesson.id,
              sourceExcerpt: safePassage,
              generatedFromSource: true,
            });
            continue;
          }
          verifiedSlides.push({ ...slide, sourceLessonId: sourceLesson.id, sourceExcerpt: resolvedExcerpt });
        }
        sendJson(res, 200, { slides: verifiedSlides });
        return;
      }
    } catch (error) {
      if (error instanceof GroqApiError) {
        sendJson(res, error.status, {
          code: error.code,
          error: error.userMessageVi,
          retryAfterSec: error.retryAfterSec,
        });
        return;
      }
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Không thể tạo bài trình chiếu lúc này.',
      });
    } finally {
      limiter.release(identity);
    }
  };
}

export default createSlidesHandler();
