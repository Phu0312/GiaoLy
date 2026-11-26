import { z } from 'zod';

export const optionKeySchema = z.enum(['A', 'B', 'C', 'D']);
export const difficultyLevelSchema = z.enum(['Dễ', 'Trung bình', 'Khó']);
export const ageGroupSchema = z.enum([
  '7–8 tuổi (Khai tâm)',
  '8–9 tuổi (Rước lễ)',
  '9–10 tuổi (Thêm sức)',
  '7–10 tuổi (Chung)',
]);

export const MAX_IMAGE_DATA_URL_CHARS = 2_400_000;
export const MAX_EXTRACT_PAGES_PER_BATCH = 2;
export const MAX_GENERATE_SOURCE_CHARS = 60_000;
export const MAX_GENERATE_BATCH_SIZE = 5;

export const extractPageInputSchema = z.object({
  pageNumber: z.number().int().min(1).max(30),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  imageDataUrl: z
    .string()
    .min(30)
    .max(MAX_IMAGE_DATA_URL_CHARS)
    .regex(
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/,
      'Ảnh trang sách phải ở định dạng base64 JPEG/PNG/WebP hợp lệ.'
    ),
});

export const ocrProviderSchema = z.enum(['auto', 'mistral', 'gemini']);

export const extractRequestSchema = z.object({
  provider: ocrProviderSchema.optional().default('auto'),
  pages: z
    .array(extractPageInputSchema)
    .min(1, 'Cần ít nhất 1 trang ảnh để đọc nội dung.')
    .max(
      MAX_EXTRACT_PAGES_PER_BATCH,
      `Mỗi lượt xử lý tối đa ${MAX_EXTRACT_PAGES_PER_BATCH} trang ảnh để tránh quá tải.`
    ),
});

export const compareOcrRequestSchema = z.object({
  page: extractPageInputSchema,
});

export const extractedBlockSchema = z.object({
  id: z.string().trim().min(1).max(40),
  pageNumber: z.number().int().min(1).max(30),
  kind: z.enum([
    'title',
    'paragraph',
    'key_point',
    'term',
    'quote',
    'uncertain',
  ]),
  text: z.string().trim().min(1).max(4000),
  needsReview: z.boolean(),
});

export const extractedPageSchema = z.object({
  pageNumber: z.number().int().min(1).max(30),
  lessonTitle: z.string().trim().max(200),
  mainSummary: z.string().trim().max(1500),
  blocks: z.array(extractedBlockSchema).max(60),
  keyPoints: z.array(z.string().trim().max(400)).max(25),
  catechismTerms: z.array(z.string().trim().max(300)).max(25),
  quotes: z.array(z.string().trim().max(400)).max(20),
  uncertainSegments: z.array(z.string().trim().max(400)).max(20),
  hasUnreadableParts: z.boolean(),
});

export const extractResponseSchema = z.object({
  pages: z.array(extractedPageSchema).min(1).max(MAX_EXTRACT_PAGES_PER_BATCH),
});

export const generateConfigSchema = z
  .object({
    totalQuestions: z.number().int().min(1).max(30),
    easyCount: z.number().int().min(0).max(30),
    mediumCount: z.number().int().min(0).max(30),
    hardCount: z.number().int().min(0).max(30),
    ageGroup: ageGroupSchema.default('7–10 tuổi (Chung)'),
    pageRangeLabel: z.string().trim().max(120).optional().default('Tất cả trang'),
    focusTopic: z.string().trim().max(200).optional().default(''),
    strictness: z.enum(['strict_book', 'expanded_catechism']).default('strict_book'),
    difficultyOrder: z.enum(['easy_to_hard', 'mixed']).default('easy_to_hard'),
  })
  .refine(
    (c) => c.easyCount + c.mediumCount + c.hardCount === c.totalQuestions,
    {
      message:
        'Tổng số câu Dễ + Trung bình + Khó phải đúng bằng tổng số câu hỏi yêu cầu.',
      path: ['totalQuestions'],
    }
  );

export const generateRequestSchema = z
  .object({
    extractedPages: z.array(extractedPageSchema).min(1).max(30),
    config: generateConfigSchema,
    selectedPageNumbers: z.array(z.number().int().min(1).max(30)).optional(),
    existingQuestionContents: z.array(z.string().trim().max(500)).max(60).optional(),
  })
  .refine(
    (req) => {
      const totalChars = req.extractedPages.reduce(
        (acc, p) =>
          acc +
          p.lessonTitle.length +
          p.mainSummary.length +
          p.blocks.reduce((bAcc, b) => bAcc + b.text.length, 0),
        0
      );
      return totalChars <= MAX_GENERATE_SOURCE_CHARS;
    },
    {
      message: 'Tổng độ dài nội dung trích xuất vượt quá giới hạn xử lý an toàn (60.000 ký tự).',
      path: ['extractedPages'],
    }
  );

export const aiQuestionOutputSchema = z.object({
  content: z.string().trim().min(5).max(500),
  optionA: z.string().trim().min(1).max(200),
  optionB: z.string().trim().min(1).max(200),
  optionC: z.string().trim().min(1).max(200),
  optionD: z.string().trim().min(1).max(200),
  correctAnswer: optionKeySchema,
  explanation: z.string().trim().max(600),
  difficulty: difficultyLevelSchema,
  suggestedCategory: z.string().trim().max(120),
  bibleVerse: z.string().trim().max(250),
  sourcePage: z.number().int().min(0).max(30),
  sourceBlockId: z.string().trim().max(60),
  sourceExcerpt: z.string().trim().max(500),
});

export const generateResponseSchema = z.object({
  sufficientContent: z.boolean(),
  insufficientReason: z.string().trim().max(500),
  suggestedMaxQuestions: z.number().int().min(0).max(30),
  questions: z.array(aiQuestionOutputSchema).max(MAX_GENERATE_BATCH_SIZE + 2),
});

export const regenerateRequestSchema = z.object({
  extractedPages: z.array(extractedPageSchema).min(1).max(30),
  currentQuestion: z.object({
    content: z.string().trim().min(1).max(500),
    optionA: z.string().trim().min(1).max(200),
    optionB: z.string().trim().min(1).max(200),
    optionC: z.string().trim().min(1).max(200),
    optionD: z.string().trim().min(1).max(200),
    correctAnswer: optionKeySchema,
    explanation: z.string().trim().max(600).optional().default(''),
    difficulty: difficultyLevelSchema,
    bibleVerse: z.string().trim().max(250).optional().default(''),
    sourcePage: z.number().int().min(0).max(30).optional().default(1),
    sourceBlockId: z.string().trim().max(60).optional().default(''),
    sourceExcerpt: z.string().trim().max(500).optional().default(''),
  }),
  action: z.enum(['regenerate_full', 'simpler_wording', 'new_distractors']),
  targetDifficulty: difficultyLevelSchema,
  ageGroup: ageGroupSchema.default('7–10 tuổi (Chung)'),
  strictness: z.enum(['strict_book', 'expanded_catechism']).default('strict_book'),
  existingQuestionContents: z.array(z.string().trim().max(500)).max(60).optional().default([]),
});

export const regenerateResponseSchema = z.object({
  question: aiQuestionOutputSchema,
});

// Strict JSON Schemas compliant with Groq Structured Outputs (additionalProperties: false + all required)
export const EXTRACT_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['pages'],
  properties: {
    pages: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'pageNumber',
          'lessonTitle',
          'mainSummary',
          'blocks',
          'keyPoints',
          'catechismTerms',
          'quotes',
          'uncertainSegments',
          'hasUnreadableParts',
        ],
        properties: {
          pageNumber: { type: 'integer' },
          lessonTitle: { type: 'string' },
          mainSummary: { type: 'string' },
          blocks: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['id', 'pageNumber', 'kind', 'text', 'needsReview'],
              properties: {
                id: { type: 'string' },
                pageNumber: { type: 'integer' },
                kind: {
                  type: 'string',
                  enum: ['title', 'paragraph', 'key_point', 'term', 'quote', 'uncertain'],
                },
                text: { type: 'string' },
                needsReview: { type: 'boolean' },
              },
            },
          },
          keyPoints: { type: 'array', items: { type: 'string' } },
          catechismTerms: { type: 'array', items: { type: 'string' } },
          quotes: { type: 'array', items: { type: 'string' } },
          uncertainSegments: { type: 'array', items: { type: 'string' } },
          hasUnreadableParts: { type: 'boolean' },
        },
      },
    },
  },
};

const QUESTION_JSON_SCHEMA_DEF: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: [
    'content',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctAnswer',
    'explanation',
    'difficulty',
    'suggestedCategory',
    'bibleVerse',
    'sourcePage',
    'sourceBlockId',
    'sourceExcerpt',
  ],
  properties: {
    content: { type: 'string' },
    optionA: { type: 'string' },
    optionB: { type: 'string' },
    optionC: { type: 'string' },
    optionD: { type: 'string' },
    correctAnswer: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
    explanation: { type: 'string' },
    difficulty: { type: 'string', enum: ['Dễ', 'Trung bình', 'Khó'] },
    suggestedCategory: { type: 'string' },
    bibleVerse: { type: 'string' },
    sourcePage: { type: 'integer' },
    sourceBlockId: { type: 'string' },
    sourceExcerpt: { type: 'string' },
  },
};

export const GENERATE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: [
    'sufficientContent',
    'insufficientReason',
    'suggestedMaxQuestions',
    'questions',
  ],
  properties: {
    sufficientContent: { type: 'boolean' },
    insufficientReason: { type: 'string' },
    suggestedMaxQuestions: { type: 'integer' },
    questions: {
      type: 'array',
      items: QUESTION_JSON_SCHEMA_DEF,
    },
  },
};

export const REGENERATE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['question'],
  properties: {
    question: QUESTION_JSON_SCHEMA_DEF,
  },
};

function asRecord(val: unknown): Record<string, unknown> | null {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asTrimmedString(val: unknown, maxLen: number): string {
  if (typeof val === 'string') return val.trim().slice(0, maxLen);
  if (typeof val === 'number' && Number.isFinite(val)) {
    return String(val).slice(0, maxLen);
  }
  return '';
}

function asStringArray(
  val: unknown,
  maxItems: number,
  maxItemLen: number
): string[] {
  if (!Array.isArray(val)) {
    const single = asTrimmedString(val, maxItemLen);
    return single ? [single] : [];
  }
  const out: string[] = [];
  for (const item of val) {
    if (out.length >= maxItems) break;
    let str = '';
    if (typeof item === 'string') {
      str = item.trim();
    } else {
      const obj = asRecord(item);
      if (obj) {
        str = asTrimmedString(
          obj.text ?? obj.term ?? obj.title ?? obj.content ?? obj.value,
          maxItemLen
        );
      }
    }
    if (str) out.push(str.slice(0, maxItemLen));
  }
  return out;
}

const VALID_BLOCK_KINDS = new Set([
  'title',
  'paragraph',
  'key_point',
  'term',
  'quote',
  'uncertain',
]);

function normalizeBlockKind(
  rawKind: unknown
): 'title' | 'paragraph' | 'key_point' | 'term' | 'quote' | 'uncertain' {
  const k = typeof rawKind === 'string' ? rawKind.trim().toLowerCase() : '';
  if (VALID_BLOCK_KINDS.has(k)) {
    return k as 'title' | 'paragraph' | 'key_point' | 'term' | 'quote' | 'uncertain';
  }
  if (k === 'heading' || k === 'header' || k === 'subtitle') return 'title';
  if (k === 'keypoint' || k === 'important' || k === 'bullet' || k === 'main_point') {
    return 'key_point';
  }
  if (k === 'glossary' || k === 'vocabulary' || k === 'definition') return 'term';
  if (k === 'bible' || k === 'citation' || k === 'scripture') return 'quote';
  if (k === 'unclear' || k === 'blurry' || k === 'unreadable') return 'uncertain';
  return 'paragraph';
}

export function normalizeExtractPayload(
  raw: unknown,
  inputPages: Array<{ pageNumber: number }> = []
): unknown {
  let rawPages: unknown[] | null = null;
  if (Array.isArray(raw)) {
    rawPages = raw;
  } else {
    const root = asRecord(raw);
    if (!root) return raw;
    if (Array.isArray(root.pages)) {
      rawPages = root.pages;
    } else if (Array.isArray(root.results)) {
      rawPages = root.results;
    } else if (
      'lessonTitle' in root ||
      'title' in root ||
      'blocks' in root ||
      'paragraphs' in root ||
      'mainSummary' in root ||
      'text' in root ||
      'content' in root
    ) {
      rawPages = [root];
    } else {
      return raw;
    }
  }

  const normalizedPages = rawPages.slice(0, MAX_EXTRACT_PAGES_PER_BATCH).map((entry, idx) => {
    const obj = asRecord(entry);
    if (!obj) return entry;

    const rawPageNum = Number(obj.pageNumber ?? obj.page);
    const targetPageNum =
      inputPages[idx]?.pageNumber ??
      (Number.isInteger(rawPageNum) && rawPageNum >= 1 && rawPageNum <= 30
        ? rawPageNum
        : idx + 1);

    const lessonTitle = asTrimmedString(
      obj.lessonTitle ?? obj.title ?? obj.heading ?? obj.topic,
      200
    );
    const mainSummary = asTrimmedString(
      obj.mainSummary ?? obj.summary ?? obj.overview,
      1500
    );
    const keyPoints = asStringArray(
      obj.keyPoints ?? obj.key_points ?? obj.mainPoints,
      25,
      400
    );
    const catechismTerms = asStringArray(
      obj.catechismTerms ?? obj.terms ?? obj.vocabulary,
      25,
      300
    );
    const quotes = asStringArray(
      obj.quotes ?? obj.citations ?? obj.bibleQuotes,
      20,
      400
    );
    const uncertainSegments = asStringArray(
      obj.uncertainSegments ?? obj.unreadableSegments,
      20,
      400
    );
    const hasUnreadableParts =
      typeof obj.hasUnreadableParts === 'boolean'
        ? obj.hasUnreadableParts
        : uncertainSegments.length > 0;

    const rawBlocksCandidate = Array.isArray(obj.blocks)
      ? obj.blocks
      : Array.isArray(obj.paragraphs)
        ? obj.paragraphs
        : Array.isArray(obj.sections)
          ? obj.sections
          : Array.isArray(obj.content)
            ? obj.content
            : null;

    const blocks: Array<{
      id: string;
      pageNumber: number;
      kind: 'title' | 'paragraph' | 'key_point' | 'term' | 'quote' | 'uncertain';
      text: string;
      needsReview: boolean;
    }> = [];

    if (rawBlocksCandidate) {
      for (let bIdx = 0; bIdx < rawBlocksCandidate.length && blocks.length < 60; bIdx++) {
        const b = rawBlocksCandidate[bIdx];
        if (typeof b === 'string') {
          const text = b.trim().slice(0, 4000);
          if (text) {
            blocks.push({
              id: `p${targetPageNum}-b${blocks.length + 1}`,
              pageNumber: targetPageNum,
              kind: 'paragraph',
              text,
              needsReview: false,
            });
          }
          continue;
        }
        const bObj = asRecord(b);
        if (!bObj) continue;
        const text = asTrimmedString(
          bObj.text ?? bObj.content ?? bObj.value ?? bObj.body,
          4000
        );
        if (!text) continue;
        const kind = normalizeBlockKind(bObj.kind ?? bObj.type);
        const needsReview =
          typeof bObj.needsReview === 'boolean'
            ? bObj.needsReview
            : kind === 'uncertain';
        const id =
          asTrimmedString(bObj.id, 40) ||
          `p${targetPageNum}-b${blocks.length + 1}`;
        blocks.push({
          id,
          pageNumber: targetPageNum,
          kind,
          text,
          needsReview,
        });
      }
    }

    if (blocks.length === 0) {
      const plainText = asTrimmedString(
        obj.text ?? (typeof obj.content === 'string' ? obj.content : '') ?? obj.fullText,
        12000
      );
      if (plainText) {
        const chunks = plainText
          .split(/\n{2,}/)
          .map((c) => c.trim())
          .filter(Boolean);
        chunks.slice(0, 60).forEach((chunk, bIdx) => {
          blocks.push({
            id: `p${targetPageNum}-b${bIdx + 1}`,
            pageNumber: targetPageNum,
            kind: 'paragraph',
            text: chunk.slice(0, 4000),
            needsReview: false,
          });
        });
      } else {
        const synthesized = [
          ...(lessonTitle ? [{ kind: 'title' as const, text: lessonTitle }] : []),
          ...(mainSummary ? [{ kind: 'paragraph' as const, text: mainSummary }] : []),
          ...keyPoints.map((kp) => ({ kind: 'key_point' as const, text: kp })),
          ...quotes.map((qt) => ({ kind: 'quote' as const, text: qt })),
        ];
        synthesized.slice(0, 60).forEach((item, bIdx) => {
          blocks.push({
            id: `p${targetPageNum}-b${bIdx + 1}`,
            pageNumber: targetPageNum,
            kind: item.kind,
            text: item.text,
            needsReview: false,
          });
        });
      }
    }

    return {
      pageNumber: targetPageNum,
      lessonTitle,
      mainSummary,
      blocks,
      keyPoints,
      catechismTerms,
      quotes,
      uncertainSegments,
      hasUnreadableParts,
    };
  });

  return { pages: normalizedPages };
}

function normalizeAnswerLetter(raw: unknown): unknown {
  if (typeof raw === 'number' && raw >= 0 && raw <= 3) {
    return ['A', 'B', 'C', 'D'][Math.trunc(raw)];
  }
  if (typeof raw !== 'string') return raw;
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'A' || cleaned === 'B' || cleaned === 'C' || cleaned === 'D') {
    return cleaned;
  }
  if (cleaned === '0' || cleaned === '1' || cleaned === '2' || cleaned === '3') {
    return ['A', 'B', 'C', 'D'][Number(cleaned)];
  }
  const match = cleaned.match(/^(?:ĐÁP ÁN\s+|OPTION\s+)?([ABCD])(?:[.):\s].*)?$/);
  return match ? match[1] : raw;
}

function normalizeQuestionDifficulty(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  const lower = raw.trim().toLowerCase();
  if (lower === 'dễ' || lower === 'de' || lower === 'easy') return 'Dễ';
  if (
    lower === 'trung bình' ||
    lower === 'trung binh' ||
    lower === 'vừa' ||
    lower === 'vua' ||
    lower === 'medium' ||
    lower === 'tb'
  ) {
    return 'Trung bình';
  }
  if (lower === 'khó' || lower === 'kho' || lower === 'hard') return 'Khó';
  return raw.trim();
}

export function normalizeQuestionItem(raw: unknown): unknown {
  const obj = asRecord(raw);
  if (!obj) return raw;

  let optionA = obj.optionA;
  let optionB = obj.optionB;
  let optionC = obj.optionC;
  let optionD = obj.optionD;

  if (
    (optionA === undefined || optionB === undefined || optionC === undefined || optionD === undefined) &&
    obj.options !== undefined
  ) {
    if (Array.isArray(obj.options)) {
      optionA = optionA ?? obj.options[0];
      optionB = optionB ?? obj.options[1];
      optionC = optionC ?? obj.options[2];
      optionD = optionD ?? obj.options[3];
    } else {
      const optsObj = asRecord(obj.options);
      if (optsObj) {
        optionA = optionA ?? optsObj.A ?? optsObj.a;
        optionB = optionB ?? optsObj.B ?? optsObj.b;
        optionC = optionC ?? optsObj.C ?? optsObj.c;
        optionD = optionD ?? optsObj.D ?? optsObj.d;
      }
    }
  }

  const sourceExcerpt = asTrimmedString(
    obj.sourceExcerpt ?? obj.excerpt ?? obj.quote,
    500
  );
  const rawSourcePage = Number(obj.sourcePage ?? obj.pageNumber ?? obj.page);
  const sourcePage =
    Number.isInteger(rawSourcePage) && rawSourcePage >= 0 && rawSourcePage <= 30
      ? rawSourcePage
      : sourceExcerpt
        ? 1
        : 0;

  return {
    content: asTrimmedString(obj.content ?? obj.question ?? obj.prompt, 500),
    optionA: asTrimmedString(optionA, 200),
    optionB: asTrimmedString(optionB, 200),
    optionC: asTrimmedString(optionC, 200),
    optionD: asTrimmedString(optionD, 200),
    correctAnswer: normalizeAnswerLetter(
      obj.correctAnswer ?? obj.answer ?? obj.correct
    ),
    explanation: asTrimmedString(obj.explanation ?? obj.explain ?? obj.reason, 600),
    difficulty: normalizeQuestionDifficulty(obj.difficulty ?? 'Dễ'),
    suggestedCategory:
      asTrimmedString(obj.suggestedCategory ?? obj.category ?? obj.topic, 120) ||
      'Kiến thức giáo lý tổng hợp',
    bibleVerse: asTrimmedString(obj.bibleVerse ?? obj.verse, 250),
    sourcePage,
    sourceBlockId: asTrimmedString(obj.sourceBlockId ?? obj.blockId, 60),
    sourceExcerpt,
  };
}

export function normalizeGeneratePayload(
  raw: unknown,
  requestedTotal: number
): unknown {
  if (Array.isArray(raw)) {
    return {
      sufficientContent: true,
      insufficientReason: '',
      suggestedMaxQuestions: Math.min(30, Math.max(0, requestedTotal)),
      questions: raw.map(normalizeQuestionItem),
    };
  }

  const obj = asRecord(raw);
  if (!obj || !Array.isArray(obj.questions)) {
    return raw;
  }

  const rawSuggestedMax = Number(obj.suggestedMaxQuestions);
  const suggestedMaxQuestions =
    Number.isInteger(rawSuggestedMax) && rawSuggestedMax >= 0 && rawSuggestedMax <= 30
      ? rawSuggestedMax
      : Math.min(30, Math.max(0, requestedTotal));

  return {
    sufficientContent:
      typeof obj.sufficientContent === 'boolean' ? obj.sufficientContent : true,
    insufficientReason: asTrimmedString(obj.insufficientReason, 500),
    suggestedMaxQuestions,
    questions: obj.questions.map(normalizeQuestionItem),
  };
}

export function normalizeRegeneratePayload(raw: unknown): unknown {
  const obj = asRecord(raw);
  if (!obj) return raw;
  if ('question' in obj) {
    return { question: normalizeQuestionItem(obj.question) };
  }
  if ('content' in obj || 'optionA' in obj || 'options' in obj) {
    return { question: normalizeQuestionItem(obj) };
  }
  return raw;
}
