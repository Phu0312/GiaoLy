import { describe, it, expect, beforeEach } from 'vitest';
import Dexie from 'dexie';
import { LittleFaithDatabase } from '@/database/db';
import { QuizService } from '@/services/quizService';
import {
  areFourOptionsDistinct,
  computeDefaultDistribution,
  findDuplicateQuestionIndices,
  hasForbiddenOptionText,
  validateAiDraftQuestion,
  validateDifficultyDistribution,
} from '@/features/ai-quiz-generator/aiQuizValidation';
import {
  balanceAnswerPositions,
  postProcessGeneratedQuestions,
  verifyQuestionEvidence,
} from '../../api/_lib/qualityValidator';
import {
  extractResponseSchema,
  generateConfigSchema,
  generateResponseSchema,
  normalizeExtractPayload,
  normalizeGeneratePayload,
} from '../../api/_lib/schemas';
import {
  calculateCompletionTokenBudget,
  callGroqStructuredJson,
  estimateRequestTokenBreakdown,
  extractJsonFromModelText,
  parseGroqRetryWaitMs,
} from '../../api/_lib/groqClient';
import {
  createGenerateHandler,
  splitDifficultyCountsIntoBatches,
} from '../../api/ai/generate';
import { buildGenerateMessages } from '../../api/_lib/prompts';
import { GENERATE_JSON_SCHEMA } from '../../api/_lib/schemas';
import { RateLimiter } from '../../api/_lib/security';
import { ApiResponse } from '../../api/_lib/http';
import { AiGeneratedQuestionDraft, ExtractedPageResult } from '@/types/aiQuiz';

describe('AI Quiz Unit Tests – Tài liệu, Schema, Chất lượng & Bản nháp', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Kiểm tra phân bổ độ khó và tổng số câu hỏi (mặc định 10 = 5 Dễ + 3 Trung bình + 2 Khó)', () => {
    expect(computeDefaultDistribution(10)).toEqual({
      easyCount: 5,
      mediumCount: 3,
      hardCount: 2,
    });

    expect(validateDifficultyDistribution(10, 5, 3, 2).valid).toBe(true);
    expect(validateDifficultyDistribution(10, 4, 3, 2).valid).toBe(false);
    expect(validateDifficultyDistribution(0, 0, 0, 0).valid).toBe(false);

    const badServerConfig = generateConfigSchema.safeParse({
      totalQuestions: 10,
      easyCount: 6,
      mediumCount: 3,
      hardCount: 2,
    });
    expect(badServerConfig.success).toBe(false);
  });

  it('Kiểm tra 4 đáp án khác biệt, đáp án cấm ("Tất cả đều đúng", "Cả A và B") và trùng lặp câu hỏi', () => {
    expect(areFourOptionsDistinct('A', 'B', 'C', 'D')).toBe(true);
    expect(areFourOptionsDistinct('Bêlem', 'Bêlem', 'Nadarét', 'Cana')).toBe(
      false
    );

    expect(hasForbiddenOptionText('Tất cả đều đúng')).toBe(true);
    expect(hasForbiddenOptionText('Cả A và B đều đúng')).toBe(true);
    expect(hasForbiddenOptionText('Không có đáp án nào đúng')).toBe(true);
    expect(hasForbiddenOptionText('Thánh Phêrô')).toBe(false);

    const draftQ: AiGeneratedQuestionDraft = {
      localId: 'q1',
      content: 'Thiên Chúa dựng nên trời đất trong mấy ngày?',
      optionA: '6 ngày và nghỉ ngày thứ 7',
      optionB: '2 ngày',
      optionC: '10 ngày',
      optionD: 'Tất cả đều đúng',
      correctAnswer: 'A',
      explanation: 'Theo sách Sáng Thế.',
      bibleVerse: '',
      difficulty: 'Dễ',
      points: 10,
      category: 'Thiên Chúa tạo dựng',
      imageUrl: '',
      sourcePage: 1,
      sourceBlockId: 'p1-b1',
      sourceExcerpt: 'Thiên Chúa dựng nên muôn loài trong sáu ngày.',
      reviewStatus: 'verified',
      evidenceVerified: true,
      qualityWarnings: [],
      manuallyEdited: false,
      aiGenerated: true,
    };

    const check = validateAiDraftQuestion(draftQ);
    expect(check.valid).toBe(true);
    expect(check.warnings.length).toBeGreaterThan(0);

    const dupIndices = findDuplicateQuestionIndices([
      { content: 'Chúa Giêsu đã sinh ra tại thành phố nào ở Giuđê?' },
      { content: 'Chúa Giêsu đã sinh ra tại thành phố nào ở vùng Giuđê?' },
      { content: 'Ai là Mẹ của Chúa Giêsu Kitô?' },
    ]);
    expect(dupIndices).toEqual([1]);
  });

  it('Đối chiếu nguồn trích dẫn: đánh dấu verified khi khớp và needs_review khi bịa nguồn', () => {
    const pages: ExtractedPageResult[] = [
      {
        pageNumber: 1,
        lessonTitle: 'Bài 1: Thiên Chúa tạo dựng',
        mainSummary: 'Thiên Chúa tạo dựng trời đất và con người.',
        blocks: [
          {
            id: 'p1-b1',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Thiên Chúa là Đấng dựng nên trời đất muôn vật và yêu thương con người.',
            needsReview: false,
          },
        ],
        keyPoints: [],
        catechismTerms: [],
        quotes: [],
        uncertainSegments: [],
        hasUnreadableParts: false,
      },
    ];

    const validEvidence = verifyQuestionEvidence(
      {
        content: 'Ai dựng nên trời đất muôn vật?',
        optionA: 'Thiên Chúa',
        optionB: 'Các thiên thần',
        optionC: 'Vua Đavít',
        optionD: 'Ông Môsê',
        correctAnswer: 'A',
        explanation: 'Thiên Chúa là Đấng Tạo Hóa.',
        difficulty: 'Dễ',
        suggestedCategory: 'Thiên Chúa tạo dựng',
        bibleVerse: '',
        sourcePage: 1,
        sourceBlockId: 'p1-b1',
        sourceExcerpt: 'Thiên Chúa là Đấng dựng nên trời đất muôn vật',
      },
      pages
    );
    expect(validEvidence.evidenceVerified).toBe(true);
    expect(validEvidence.matchedBlockId).toBe('p1-b1');

    const hallucinated = postProcessGeneratedQuestions(
      [
        {
          content: 'Nội dung hoàn toàn không có trong sách?',
          optionA: 'Đáp án 1',
          optionB: 'Đáp án 2',
          optionC: 'Đáp án 3',
          optionD: 'Đáp án 4',
          correctAnswer: 'A',
          explanation: 'Không rõ nguồn',
          difficulty: 'Dễ',
          suggestedCategory: 'Kinh Thánh',
          bibleVerse: '',
          sourcePage: 9,
          sourceBlockId: 'p9-b9',
          sourceExcerpt: 'Đoạn trích bịa đặt không tồn tại ở đâu cả',
        },
      ],
      pages,
      'easy_to_hard'
    );
    expect(hallucinated[0].evidenceVerified).toBe(false);
    expect(hallucinated[0].reviewStatus).toBe('needs_review');
  });

  it('Cân bằng vị trí đáp án A/B/C/D mà không làm sai đáp án đúng hay câu tham chiếu chữ cái', () => {
    const questions = [0, 1, 2, 3].map((i) => ({
      content: `Câu ${i + 1}`,
      optionA: 'Đáp án đúng thật sự',
      optionB: 'Nhiễu 1',
      optionC: 'Nhiễu 2',
      optionD: 'Nhiễu 3',
      correctAnswer: 'A' as const,
    }));

    const balanced = balanceAnswerPositions(questions);
    expect(balanced.map((q) => q.correctAnswer)).toEqual(['A', 'B', 'C', 'D']);
    // Đáp án đúng của câu 2 được hoán vị chính xác sang C
    expect(balanced[2].optionC).toBe('Đáp án đúng thật sự');
  });

  it('Validate JSON AI trả về bằng Zod và tách JSON từ markdown fence an toàn', () => {
    const parsedFromFence = extractJsonFromModelText(
      '```json\n{"pages": []}\n```'
    );
    expect(parsedFromFence).toEqual({ pages: [] });

    expect(() => extractJsonFromModelText('not json at all')).toThrow();

    expect(
      extractResponseSchema.safeParse({
        pages: [
          {
            pageNumber: 1,
            lessonTitle: 'Bài 1',
            mainSummary: 'Tóm tắt',
            blocks: [
              {
                id: 'p1-b1',
                pageNumber: 1,
                kind: 'paragraph',
                text: 'Thiên Chúa là Cha yêu thương.',
                needsReview: false,
              },
            ],
            keyPoints: [],
            catechismTerms: [],
            quotes: [],
            uncertainSegments: [],
            hasUnreadableParts: false,
          },
        ],
      }).success
    ).toBe(true);

    expect(
      generateResponseSchema.safeParse({ sufficientContent: true }).success
    ).toBe(false);
  });

  it('Lưu & khôi phục bản nháp AI trong Dexie và migration v2 → v3 bảo toàn dữ liệu cũ', async () => {
    const dbName = `MigrationTestDB_${Date.now()}_${Math.random()}`;

    // Tạo DB ở version 2 với dữ liệu bộ câu hỏi sẵn có
    const legacyDb = new Dexie(dbName);
    legacyDb.version(2).stores({
      quizzes: 'id, title, category, updatedAt, createdAt',
      questions: 'id, quizId, orderIndex',
      customCategories: 'id, &name',
      kvStore: 'key',
      gameSessions: 'id, quizId, gameMode, savedAt',
    });
    await legacyDb.open();
    await legacyDb.table('quizzes').put({
      id: 'legacy-quiz-1',
      title: 'Bộ câu hỏi cũ trước nâng cấp AI',
      description: 'Dữ liệu cũ phải nguyên vẹn',
      category: 'Chúa Giêsu',
      recommendedAge: '7–10 tuổi (Chung)',
      difficulty: 'Dễ',
      questionCount: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    await legacyDb.table('questions').put({
      id: 'legacy-q-1',
      quizId: 'legacy-quiz-1',
      orderIndex: 0,
      content: 'Câu hỏi cũ vẫn hoạt động?',
      optionA: 'Có',
      optionB: 'Không',
      optionC: 'Chưa biết',
      optionD: 'Khác',
      correctAnswer: 'A',
      difficulty: 'Dễ',
      points: 10,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    legacyDb.close();

    // Mở lại bằng LittleFaithDatabase (version 3)
    const upgradedDb = new LittleFaithDatabase(dbName);
    const svc = new QuizService(upgradedDb);
    const loadedLegacy = await svc.getQuizById('legacy-quiz-1');

    expect(loadedLegacy).not.toBeNull();
    expect(loadedLegacy?.title).toBe('Bộ câu hỏi cũ trước nâng cấp AI');
    expect(loadedLegacy?.questions).toHaveLength(1);
    upgradedDb.close();
  });

  it('Chuẩn hóa output JSON linh hoạt từ Vision/Text model mà vẫn giữ kiểm tra Zod chặt chẽ', () => {
    // Model Vision trả về single-page thiếu mảng phụ và dùng field "paragraphs" thay "blocks"
    const partialVisionOutput = {
      title: 'Bài 2 – Thiên Chúa Yêu Thương',
      summary: 'Chúa luôn yêu thương các em nhỏ.',
      paragraphs: [
        'Hãy yêu thương nhau như Thầy đã yêu thương anh em.',
        { kind: 'heading', content: 'Ghi nhớ' },
      ],
    };
    const normalizedExtract = normalizeExtractPayload(partialVisionOutput, [
      { pageNumber: 2 },
    ]);
    const extractParsed = extractResponseSchema.safeParse(normalizedExtract);
    expect(extractParsed.success).toBe(true);
    if (extractParsed.success) {
      expect(extractParsed.data.pages[0].pageNumber).toBe(2);
      expect(extractParsed.data.pages[0].lessonTitle).toBe(
        'Bài 2 – Thiên Chúa Yêu Thương'
      );
      expect(extractParsed.data.pages[0].blocks).toHaveLength(2);
      expect(extractParsed.data.pages[0].blocks[1].kind).toBe('title');
    }

    // Model Text trả options dạng object { A, B, C, D } và difficulty tiếng Anh
    const aliasedGenOutput = {
      questions: [
        {
          question: 'Chúa dạy chúng ta điều răn nào quan trọng nhất?',
          options: {
            A: 'Mến Chúa và yêu người',
            B: 'Đi chơi thật nhiều',
            C: 'Không cần cầu nguyện',
            D: 'Làm việc tùy ý',
          },
          answer: 'a',
          difficulty: 'Easy',
          sourcePage: 2,
          sourceExcerpt: 'Hãy yêu thương nhau',
        },
      ],
    };
    const genParsed = generateResponseSchema.safeParse(
      normalizeGeneratePayload(aliasedGenOutput, 1)
    );
    expect(genParsed.success).toBe(true);
    if (genParsed.success) {
      expect(genParsed.data.questions[0].optionA).toBe(
        'Mến Chúa và yêu người'
      );
      expect(genParsed.data.questions[0].correctAnswer).toBe('A');
      expect(genParsed.data.questions[0].difficulty).toBe('Dễ');
    }

    // Payload sai cấu trúc căn bản (thiếu questions) vẫn phải bị từ chối
    expect(
      generateResponseSchema.safeParse(
        normalizeGeneratePayload({ sufficientContent: true }, 5)
      ).success
    ).toBe(false);
  });

  it('Phân tích chính xác thời gian chờ reset rate-limit TPM từ phản hồi 429 của Groq', () => {
    expect(
      parseGroqRetryWaitMs(
        null,
        'Rate limit reached on tokens per minute (TPM). Please try again in 14.5s.',
        0
      )
    ).toBe(15_100);

    expect(
      parseGroqRetryWaitMs(
        null,
        'Rate limit reached. Please try again in 850ms.',
        0
      )
    ).toBe(1450);

    expect(
      parseGroqRetryWaitMs(
        null,
        'Rate limit reached. Please try again in 1m10s.',
        0
      )
    ).toBe(22_000);
  });

  it('Bài 21 (~774 ký tự nguồn), 10 câu (5 Dễ, 3 Trung bình, 2 Khó): tính đủ token toàn request, chia 2 batch 5 câu và giữ đúng phân bổ độ khó', async () => {
    const lesson21Pages: ExtractedPageResult[] = [
      {
        pageNumber: 1,
        lessonTitle: 'Bài 21: Điều răn thứ hai: Tôn kính Danh Thiên Chúa',
        mainSummary: '',
        blocks: [
          {
            id: 'l1-b0',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Lời Chúa: “Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng, vì Đức Chúa không dung tha kẻ dùng Danh Người một cách bất xứng.”\nXh 20, 7',
            needsReview: false,
          },
          {
            id: 'l1-b1',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Ý chính 1: Tôn kính Danh Thiên Chúa vì Danh Người là Thánh',
            needsReview: false,
          },
          {
            id: 'l1-b2',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Ý chính 2: Ý nghĩa tên thánh khi lãnh nhận bí tích Rửa Tội',
            needsReview: false,
          },
          {
            id: 'l1-b3',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Hỏi đáp 078: H. Điều răn thứ hai dạy chúng ta sự gì?\nT. Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
            needsReview: false,
          },
          {
            id: 'l1-b4',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Hỏi đáp 079: H. Chúng ta phải tôn kính Danh Chúa thế nào?\nT. Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
            needsReview: false,
          },
          {
            id: 'l1-b5',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Hỏi đáp 080: H. Việc nhận tên thánh rửa tội có ý nghĩa gì?\nT. Một là được chính thức có tên trong Hội Thánh. Hai là xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài.',
            needsReview: false,
          },
          {
            id: 'l1-b6',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Thực hành: Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
            needsReview: false,
          },
        ],
        keyPoints: [],
        catechismTerms: [],
        quotes: [],
        uncertainSegments: [],
        hasUnreadableParts: false,
      },
    ];

    const sourceChars = lesson21Pages[0].blocks.reduce(
      (sum, b) => sum + b.text.length,
      0
    );
    expect(sourceChars).toBeGreaterThanOrEqual(750);
    expect(sourceChars).toBeLessThanOrEqual(820);

    // Không chia vô điều kiện khi số câu <= 5
    expect(splitDifficultyCountsIntoBatches(2, 1, 1, 5)).toEqual([
      { batchCount: 4, easyCount: 2, mediumCount: 1, hardCount: 1 },
    ]);

    // Chia đều 10 câu (5 Dễ, 3 Trung bình, 2 Khó) thành 2 batch 5 câu
    const batches = splitDifficultyCountsIntoBatches(5, 3, 2, 5);
    expect(batches).toHaveLength(2);
    expect(batches[0].batchCount).toBe(5);
    expect(batches[1].batchCount).toBe(5);
    expect(batches.reduce((s, b) => s + b.easyCount, 0)).toBe(5);
    expect(batches.reduce((s, b) => s + b.mediumCount, 0)).toBe(3);
    expect(batches.reduce((s, b) => s + b.hardCount, 0)).toBe(2);

    const messages = buildGenerateMessages(lesson21Pages, {
      ...batches[0],
      ageGroup: '7–10 tuổi (Chung)',
      focusTopic: '',
      strictness: 'strict_book',
      existingQuestionContents: [],
    });
    const outputBudget = calculateCompletionTokenBudget(
      batches[0].batchCount,
      'openai/gpt-oss-120b'
    );
    expect(outputBudget).toBeGreaterThanOrEqual(4096);

    const breakdown = estimateRequestTokenBreakdown({
      model: 'openai/gpt-oss-120b',
      messages,
      jsonSchema: GENERATE_JSON_SCHEMA,
      sourceChars,
      outputTokenBudget: outputBudget,
    });
    // Phải tính cả system prompt, metadata wrapper, schema và output budget (> 774 ký tự rất nhiều)
    expect(breakdown.systemPromptChars).toBeGreaterThan(900);
    expect(breakdown.userPromptChars).toBeGreaterThan(sourceChars);
    expect(breakdown.schemaChars).toBeGreaterThan(400);
    expect(breakdown.estimatedInputTokens).toBeGreaterThan(1000);
    expect(breakdown.exceedsContextWindow).toBe(false);

    // Gọi createGenerateHandler cho 10 câu hỏi từ Bài 21
    const distinctTopics = [
      ['Điều răn thứ hai dạy chúng ta điều gì?', 'l1-b3', 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.'],
      ['Sách Xuất Hành 20,7 nhắc nhở điều gì về Danh Đức Chúa?', 'l1-b0', 'Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng'],
      ['Vì sao chúng ta phải tôn kính Danh Thiên Chúa?', 'l1-b1', 'Tôn kính Danh Thiên Chúa vì Danh Người là Thánh'],
      ['Chúng ta phải tôn kính Danh Chúa bằng những việc nào?', 'l1-b4', 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.'],
      ['Khi đi ngang qua nhà thờ, thiếu nhi thực hành tôn kính Chúa thế nào?', 'l1-b6', 'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.'],
      ['Ý nghĩa thứ nhất của việc nhận tên thánh khi Rửa Tội là gì?', 'l1-b5', 'Một là được chính thức có tên trong Hội Thánh.'],
      ['Ý nghĩa thứ hai của việc nhận tên thánh bổn mạng là gì?', 'l1-b5', 'Hai là xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài.'],
      ['Khi vào trong nhà thờ, thái độ nào thể hiện lòng tôn kính Danh Chúa?', 'l1-b6', 'Em luôn nghiêm trang khi vào nhà thờ'],
      ['Bạn nhỏ cầu xin vị thánh bổn mạng chuyển cầu và noi gương ngài là đang sống ý nghĩa nào?', 'l1-b2', 'Ý nghĩa tên thánh khi lãnh nhận bí tích Rửa Tội'],
      ['Trong giờ cầu nguyện, em chúc tụng và ca ngợi Danh Chúa là thực thi điều răn thứ mấy?', 'l1-b4', 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.'],
    ];

    let topicCursor = 0;
    const observedMaxTokens: number[] = [];
    const handler = createGenerateHandler({
      rateLimiter: new RateLimiter(),
      accessCodeOverride: '',
      getConfig: () => ({
        apiKey: 'gsk_test_key',
        visionModel: 'qwen/qwen3.8-27b',
        textModel: 'openai/gpt-oss-120b',
        timeoutMs: 10000,
        maxRetries: 1,
      }),
      callGroq: async (opts) => {
        observedMaxTokens.push(opts.maxTokens ?? 0);
        const batchIdx = observedMaxTokens.length - 1;
        const quota = batches[batchIdx];
        const diffs: Array<'Dễ' | 'Trung bình' | 'Khó'> = [
          ...Array(quota.easyCount).fill('Dễ'),
          ...Array(quota.mediumCount).fill('Trung bình'),
          ...Array(quota.hardCount).fill('Khó'),
        ];
        const questions = diffs.map((difficulty) => {
          const [qText, blockId, excerpt] = distinctTopics[topicCursor++];
          return {
            content: qText,
            optionA: excerpt,
            optionB: 'Không cần thực hành mỗi ngày',
            optionC: 'Chỉ dành cho người lớn',
            optionD: 'Chỉ áp dụng vào dịp lễ Tết',
            correctAnswer: 'A',
            explanation: `Theo Bài 21: ${excerpt}`,
            difficulty,
            suggestedCategory: 'Mười Điều Răn',
            bibleVerse: 'Xh 20,7',
            sourcePage: 1,
            sourceBlockId: blockId,
            sourceExcerpt: excerpt,
          };
        });
        return {
          parsedJson: {
            sufficientContent: true,
            insufficientReason: '',
            suggestedMaxQuestions: quota.batchCount,
            questions,
          },
          tokenUsage: {
            promptTokens: 1493,
            completionTokens: 1380,
            totalTokens: 2873,
            model: 'openai/gpt-oss-120b',
          },
        };
      },
    });

    let statusCode = 200;
    let body: any = null;
    const res: ApiResponse = {
      setHeader() {},
      status(c) {
        statusCode = c;
        return res;
      },
      json(d) {
        body = d;
      },
    };

    await handler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173' },
        body: {
          extractedPages: lesson21Pages,
          config: {
            totalQuestions: 10,
            easyCount: 5,
            mediumCount: 3,
            hardCount: 2,
            ageGroup: '7–10 tuổi (Chung)',
            strictness: 'strict_book',
            difficultyOrder: 'easy_to_hard',
          },
        },
      },
      res
    );

    expect(statusCode).toBe(200);
    expect(observedMaxTokens).toEqual([4800, 4800]);
    expect(body.sufficientContent).toBe(true);
    expect(body.questions).toHaveLength(10);
    expect(
      body.questions.filter((q: any) => q.difficulty === 'Dễ')
    ).toHaveLength(5);
    expect(
      body.questions.filter((q: any) => q.difficulty === 'Trung bình')
    ).toHaveLength(3);
    expect(
      body.questions.filter((q: any) => q.difficulty === 'Khó')
    ).toHaveLength(2);
    for (const q of body.questions) {
      expect(areFourOptionsDistinct(q.optionA, q.optionB, q.optionC, q.optionD)).toBe(true);
      expect(['A', 'B', 'C', 'D']).toContain(q.correctAnswer);
      expect(q.explanation.length).toBeGreaterThan(5);
      expect(q.evidenceVerified).toBe(true);
    }
  });

  it('Phân biệt rõ lỗi json_validate_failed (tự nâng max_completion_tokens), context_length_exceeded, 429 TPM/RPM, thiếu nội dung nguồn và giữ câu hợp lệ khi 1 batch lỗi', async () => {
    // 1. Khi Groq trả 400 json_validate_failed ở lượt đầu do hụt output budget -> tự tăng max_completion_tokens và thành công, KHÔNG báo lỗi vượt token đầu vào
    const sentPayloads: any[] = [];
    const retryRes = await callGroqStructuredJson({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: 'Bài 21: Tôn kính Danh Thiên Chúa' }],
      jsonSchemaName: 'catechism_quiz_generation',
      jsonSchema: GENERATE_JSON_SCHEMA,
      maxTokens: 3000,
      maxRetries: 1,
      apiKey: 'gsk_test_key',
      sleepImpl: async () => {},
      fetchImpl: async (_url, init) => {
        const parsedBody = JSON.parse(String(init?.body || '{}'));
        sentPayloads.push(parsedBody);
        if (sentPayloads.length === 1) {
          return new Response(
            JSON.stringify({
              error: {
                message: 'Failed to validate JSON. Please adjust your prompt.',
                type: 'invalid_request_error',
                code: 'json_validate_failed',
                failed_generation: '{"questions":[{"content":"token length size',
              },
            }),
            { status: 400 }
          );
        }
        return new Response(
          JSON.stringify({
            choices: [
              {
                finish_reason: 'stop',
                message: {
                  content: JSON.stringify({
                    sufficientContent: true,
                    insufficientReason: '',
                    suggestedMaxQuestions: 1,
                    questions: [],
                  }),
                },
              },
            ],
            usage: { prompt_tokens: 100, completion_tokens: 80, total_tokens: 180 },
          }),
          { status: 200 }
        );
      },
    });
    expect(retryRes.tokenUsage.totalTokens).toBe(180);
    expect(sentPayloads[0].max_completion_tokens).toBe(3000);
    expect(sentPayloads[0].reasoning_effort).toBe('low');
    expect(sentPayloads[1].max_completion_tokens).toBeGreaterThan(3000);

    // 2. Khi Groq trả 400 context_length_exceeded thật sự -> báo đúng mã GROQ_CONTEXT_LENGTH_EXCEEDED
    await expect(
      callGroqStructuredJson({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: 'test' }],
        jsonSchemaName: 'test_schema',
        jsonSchema: GENERATE_JSON_SCHEMA,
        apiKey: 'gsk_test_key',
        maxRetries: 0,
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              error: {
                code: 'context_length_exceeded',
                message: 'Please reduce the length of the messages.',
              },
            }),
            { status: 400 }
          ),
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'GROQ_CONTEXT_LENGTH_EXCEEDED',
    });

    // 3. Phân biệt 429 TPM vs 429 RPM và đọc Retry-After / reset header
    const delays: number[] = [];
    await expect(
      callGroqStructuredJson({
        model: 'openai/gpt-oss-120b',
        messages: [{ role: 'user', content: 'test' }],
        jsonSchemaName: 'test_schema',
        jsonSchema: GENERATE_JSON_SCHEMA,
        apiKey: 'gsk_test_key',
        maxRetries: 1,
        sleepImpl: async (ms) => {
          delays.push(ms);
        },
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              error: {
                message: 'Rate limit reached for tokens per minute (TPM). Please try again in 2.5s.',
              },
            }),
            {
              status: 429,
              headers: { 'x-ratelimit-remaining-tokens': '0' },
            }
          ),
      })
    ).rejects.toMatchObject({
      status: 429,
      code: 'GROQ_TPM_LIMIT',
    });
    expect(delays).toEqual([3100]);

    // 4. Khi nội dung nguồn không đủ tạo 10 câu khác nhau -> trả đúng thông báo "Nội dung bài học chưa đủ để tạo 10 câu hỏi không trùng ý"
    const shortPages: ExtractedPageResult[] = [
      {
        pageNumber: 1,
        lessonTitle: 'Bài 21',
        mainSummary: '',
        blocks: [
          {
            id: 'l1-b0',
            pageNumber: 1,
            kind: 'paragraph',
            text: 'Lời Chúa: Tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
            needsReview: false,
          },
        ],
        keyPoints: [],
        catechismTerms: [],
        quotes: [],
        uncertainSegments: [],
        hasUnreadableParts: false,
      },
    ];

    const insufficientHandler = createGenerateHandler({
      rateLimiter: new RateLimiter(),
      accessCodeOverride: '',
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: false,
          insufficientReason: 'Nguồn ngắn',
          suggestedMaxQuestions: 1,
          questions: [
            {
              content: 'Vì sao chúng ta tôn kính Danh Thiên Chúa?',
              optionA: 'Vì Danh Người là Thánh',
              optionB: 'Đáp án nhiễu 1',
              optionC: 'Đáp án nhiễu 2',
              optionD: 'Đáp án nhiễu 3',
              correctAnswer: 'A',
              explanation: 'Theo bài học: Danh Người là Thánh.',
              difficulty: 'Dễ',
              suggestedCategory: 'Giáo lý',
              bibleVerse: '',
              sourcePage: 1,
              sourceBlockId: 'l1-b0',
              sourceExcerpt: 'Tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
            },
          ],
        },
        tokenUsage: { promptTokens: 200, completionTokens: 100, totalTokens: 300, model: 'openai/gpt-oss-120b' },
      }),
    });

    let insBody: any = null;
    const insRes: ApiResponse = {
      setHeader() {},
      status() {
        return insRes;
      },
      json(d) {
        insBody = d;
      },
    };
    await insufficientHandler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173' },
        body: {
          extractedPages: shortPages,
          config: {
            totalQuestions: 10,
            easyCount: 5,
            mediumCount: 3,
            hardCount: 2,
          },
        },
      },
      insRes
    );
    expect(insBody.sufficientContent).toBe(false);
    expect(insBody.insufficientReason).toContain(
      'Nội dung bài học chưa đủ để tạo 10 câu hỏi không trùng ý'
    );
    expect(insBody.insufficientReason).not.toContain('vượt quá giới hạn token');

    // 5. Khi Batch 1 thành công và Batch 2 thất bại -> giữ lại các câu hợp lệ của Batch 1 và trả remainingQuota để thử lại
    let batchCall = 0;
    const partialHandler = createGenerateHandler({
      rateLimiter: new RateLimiter(),
      accessCodeOverride: '',
      callGroq: async () => {
        batchCall++;
        if (batchCall === 2) {
          throw new (await import('../../api/_lib/groqClient')).GroqApiError(
            429,
            'GROQ_TPM_LIMIT',
            'Chạm giới hạn TPM.',
            3
          );
        }
        return {
          parsedJson: {
            sufficientContent: true,
            insufficientReason: '',
            suggestedMaxQuestions: 5,
            questions: [
              'Điều răn thứ hai dạy thiếu nhi bổn phận gì đối với Thiên Chúa?',
              'Tại sao người tín hữu phải luôn cung kính mỗi khi nhắc đến Danh Chúa?',
              'Khi lãnh nhận bí tích Rửa Tội, việc chọn tên thánh mang lại ơn ích nào?',
              'Hằng ngày đi ngang qua thánh đường, em nhỏ nên làm cử chỉ đạo đức gì?',
              'Lời cầu nguyện nào giúp chúng ta chúc tụng và ngợi khen Danh Thánh Chúa?',
            ].map((qText, idx) => ({
              content: qText,
              optionA: 'Tôn kính Danh Thiên Chúa',
              optionB: `Nhiễu B${idx}`,
              optionC: `Nhiễu C${idx}`,
              optionD: `Nhiễu D${idx}`,
              correctAnswer: 'A',
              explanation: 'Giải thích từ bài học.',
              difficulty: idx < 2 ? 'Dễ' : idx < 4 ? 'Trung bình' : 'Khó',
              suggestedCategory: 'Giáo lý',
              bibleVerse: '',
              sourcePage: 1,
              sourceBlockId: 'l1-b0',
              sourceExcerpt: 'Tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
            })),
          },
          tokenUsage: { promptTokens: 500, completionTokens: 500, totalTokens: 1000, model: 'openai/gpt-oss-120b' },
        };
      },
    });

    let partialStatus = 200;
    let partialBody: any = null;
    const partialRes: ApiResponse = {
      setHeader() {},
      status(c) {
        partialStatus = c;
        return partialRes;
      },
      json(d) {
        partialBody = d;
      },
    };
    await partialHandler(
      {
        method: 'POST',
        headers: { host: 'localhost:5173' },
        body: {
          extractedPages: shortPages,
          config: {
            totalQuestions: 10,
            easyCount: 5,
            mediumCount: 3,
            hardCount: 2,
          },
        },
      },
      partialRes
    );
    expect(partialStatus).toBe(429);
    expect(partialBody.partialQuestions).toHaveLength(5);
    expect(partialBody.remainingQuota).toEqual({
      totalQuestions: 5,
      easyCount: 3,
      mediumCount: 1,
      hardCount: 1,
    });
  });
});
