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
  RateLimiter,
  sharedRateLimiter,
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
import {
  AccentSymbolId,
  CATECHISM_SCENE_CATALOG,
  CatechismSceneId,
  renderCatechismSceneSvg,
  ScenePaletteId,
} from '../_lib/catechismScenes.js';

const SCENE_IDS = Object.keys(CATECHISM_SCENE_CATALOG) as [
  CatechismSceneId,
  ...CatechismSceneId[],
];

const PALETTE_IDS: [ScenePaletteId, ...ScenePaletteId[]] = [
  'sky',
  'gold',
  'emerald',
  'rose',
  'lavender',
];

const ACCENT_IDS: [AccentSymbolId, ...AccentSymbolId[]] = [
  'cross',
  'dove',
  'star',
  'heart',
  'sparkle',
];

const itemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().max(600).optional().default(''),
  style: z.enum(['bright', 'calm', 'simple']).optional().default('bright'),
  template: z
    .enum(['little-angel', 'bible-storybook', 'advent', 'easter'])
    .optional(),
});

const requestSchema = z.object({
  items: z.array(itemSchema).min(1).max(15),
});

const responseSchema = z.object({
  illustrations: z.array(
    z.object({
      id: z.string().trim().min(1).max(80),
      scene: z.enum(SCENE_IDS),
      palette: z.enum(PALETTE_IDS),
      accentSymbol: z.enum(ACCENT_IDS),
      altText: z.string().trim().max(200),
    })
  ),
});

const ILLUSTRATION_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['illustrations'],
  properties: {
    illustrations: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'scene', 'palette', 'accentSymbol', 'altText'],
        properties: {
          id: { type: 'string' },
          scene: { type: 'string', enum: SCENE_IDS },
          palette: { type: 'string', enum: PALETTE_IDS },
          accentSymbol: { type: 'string', enum: ACCENT_IDS },
          altText: { type: 'string' },
        },
      },
    },
  },
};

export function sanitizeSvgIllustration(rawSvg: string): string | null {
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;

  let svg = match[0]
    .replace(
      /<(script|foreignObject|iframe|object|embed|style|image|link|meta)[^>]*>[\s\S]*?<\/\1>/gi,
      ''
    )
    .replace(
      /<(script|foreignObject|iframe|object|embed|style|image|link|meta)[^>]*\/?>/gi,
      ''
    )
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(
      /\s(?:xlink:)?href\s*=\s*(?:"(?:javascript:|data:|https?:)[^"]*"|'(?:javascript:|data:|https?:)[^']*')/gi,
      ''
    )
    .replace(/<text[\s\S]*?<\/text>/gi, '')
    .trim();

  if (
    !svg.toLowerCase().startsWith('<svg') ||
    !svg.toLowerCase().endsWith('</svg>')
  ) {
    return null;
  }

  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, '<svg viewBox="0 0 640 480"');
  }
  if (!/\bwidth\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, '<svg width="640"');
  }
  if (!/\bheight\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg/i, '<svg height="480"');
  }

  return svg;
}

export function svgToDataUrl(svg: string): string {
  const base64 = Buffer.from(svg, 'utf8').toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

interface Deps {
  rateLimiter?: RateLimiter;
  callGroq?: (options: CallGroqOptions) => Promise<CallGroqResult>;
  getConfig?: () => GroqConfig;
  accessCodeOverride?: string;
}

export function createIllustrationHandler(deps: Deps = {}) {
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
      const body = await parseJsonBody(req, 60_000);
      if (!body.ok) {
        sendJson(res, body.status, { code: body.code, error: body.error });
        return;
      }

      const parsed = requestSchema.safeParse(body.data);
      if (!parsed.success) {
        sendJson(res, 400, {
          code: 'VALIDATION_ERROR',
          error:
            parsed.error.issues[0]?.message ||
            'Dữ liệu tạo ảnh không hợp lệ.',
        });
        return;
      }

      const { items } = parsed.data;
      const cfg = getConfig();

      const catalogLines = Object.entries(CATECHISM_SCENE_CATALOG)
        .map(([id, desc]) => `- ${id}: ${desc}`)
        .join('\n');

      const templateHint = items[0]?.template
        ? `Mẫu trình chiếu đang chọn: ${items[0].template}.`
        : '';

      const itemListText = items
        .map(
          (item, idx) =>
            `${idx + 1}. id="${item.id}" | Tiêu đề: ${item.title}${item.content ? ` | Nội dung: ${item.content}` : ''}`
        )
        .join('\n');

      const result = await callGroq({
        model: cfg.textModel,
        apiKey: cfg.apiKey,
        timeoutMs: cfg.timeoutMs,
        maxRetries: cfg.maxRetries,
        jsonSchemaName: 'catechism_scene_selection',
        jsonSchema: ILLUSTRATION_JSON_SCHEMA,
        maxTokens: Math.min(6_000, Math.max(2_500, 800 + items.length * 220)),
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: [
              'Bạn là biên tập viên mỹ thuật Giáo lý Công giáo cho thiếu nhi theo phong cách Classic Catholic Storybook.',
              'Nhiệm vụ: Đọc kỹ tiêu đề và nội dung từng câu hỏi/slide giáo lý để chọn đúng 1 cảnh minh họa (scene) sát nghĩa nhất trong danh mục dưới đây, kèm bảng màu (palette) và biểu tượng phụ (accentSymbol) hài hòa.',
              'DANH MỤC CẢNH MINH HỌA:',
              catalogLines,
              templateHint,
              'BẮT BUỘC ĐA DẠNG: Mỗi mục phải chọn một cảnh (scene) KHÁC NHAU (không lặp lại scene khi số mục <= 15), đồng thời phối palette và accentSymbol khác nhau để không có 2 ảnh nào giống nhau.',
              'Trả đúng JSON theo schema với đủ tất cả các id.',
            ]
              .filter(Boolean)
              .join('\n'),
          },
          {
            role: 'user',
            content: `Hãy chọn cảnh minh họa sát nội dung nhất cho ${items.length} mục sau:\n${itemListText}`,
          },
        ],
      });

      const output = responseSchema.safeParse(result.parsedJson);
      if (!output.success) {
        sendJson(res, 502, {
          code: 'AI_SCHEMA_INVALID',
          error:
            'AI trả dữ liệu chọn ảnh minh họa chưa hợp lệ. Vui lòng thử lại.',
        });
        return;
      }

      const byId = new Map(
        output.data.illustrations.map((entry) => [entry.id, entry])
      );
      const usedScenes = new Set<CatechismSceneId>();
      const usedCombos = new Set<string>();

      const results = items.map((item, idx) => {
        const chosen = byId.get(item.id);
        let scene: CatechismSceneId =
          chosen?.scene ?? SCENE_IDS[idx % SCENE_IDS.length];
        if (usedScenes.has(scene) && usedScenes.size < SCENE_IDS.length) {
          const fallbackUnused = SCENE_IDS.find((s) => !usedScenes.has(s));
          if (fallbackUnused) scene = fallbackUnused;
        }
        usedScenes.add(scene);

        let palette: ScenePaletteId =
          chosen?.palette ?? PALETTE_IDS[idx % PALETTE_IDS.length];
        let accent: AccentSymbolId =
          chosen?.accentSymbol ?? ACCENT_IDS[idx % ACCENT_IDS.length];

        let comboKey = `${scene}:${palette}:${accent}`;
        let step = 0;
        while (
          usedCombos.has(comboKey) &&
          step < PALETTE_IDS.length * ACCENT_IDS.length
        ) {
          palette = PALETTE_IDS[(idx + step + 1) % PALETTE_IDS.length];
          accent =
            ACCENT_IDS[
              (idx + Math.floor((step + 1) / PALETTE_IDS.length)) %
                ACCENT_IDS.length
            ];
          comboKey = `${scene}:${palette}:${accent}`;
          step++;
        }
        usedCombos.add(comboKey);

        const svg = sanitizeSvgIllustration(
          renderCatechismSceneSvg(scene, palette, accent)
        );
        return {
          id: item.id,
          scene,
          imageDataUrl: svg ? svgToDataUrl(svg) : '',
          altText: chosen?.altText || `Minh họa: ${item.title}`,
        };
      });

      sendJson(res, 200, {
        illustrations: results,
        tokenUsage: result.tokenUsage,
      });
    } catch (error) {
      if (error instanceof GroqApiError) {
        sendJson(
          res,
          error.status,
          {
            code: error.code,
            error: error.userMessageVi,
            retryAfterSec: error.retryAfterSec,
          },
          error.retryAfterSec
            ? { 'Retry-After': String(error.retryAfterSec) }
            : {}
        );
        return;
      }
      sendJson(res, 500, {
        code: 'INTERNAL_ERROR',
        error: 'Không thể tạo ảnh minh họa lúc này.',
      });
    } finally {
      limiter.release(identity);
    }
  };
}

export default createIllustrationHandler();
