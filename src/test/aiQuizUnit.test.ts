import { describe, it, expect, beforeEach } from 'vitest';
import Dexie from 'dexie';
import { LittleFaithDatabase } from '@/database/db';
import { QuizService } from '@/services/quizService';
import {
  computeBlurScoreFromImageData,
  reindexPages,
  validateUploadFiles,
} from '@/features/ai-quiz-generator/documentProcessor';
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
  extractJsonFromModelText,
  parseGroqRetryWaitMs,
} from '../../api/_lib/groqClient';
import {
  createEmptyAiDraft,
  deleteAiDraft,
  loadAiDraft,
  saveAiDraft,
} from '@/features/ai-quiz-generator/aiDraftService';
import { AiGeneratedQuestionDraft, ExtractedPageResult, UploadedSourcePage } from '@/types/aiQuiz';

describe('AI Quiz Unit Tests – Tài liệu, Schema, Chất lượng & Bản nháp', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('Kiểm tra validateUploadFiles chấp nhận JPG/PNG/WebP/PDF và từ chối định dạng/dung lượng sai', () => {
    const validJpg = new File(['abc'], 'trang1.jpg', { type: 'image/jpeg' });
    const validPdf = new File(['pdf'], 'giaoly.pdf', { type: 'application/pdf' });
    const badExe = new File(['virus'], 'setup.exe', {
      type: 'application/x-msdownload',
    });
    const emptyFile = new File([], 'rong.png', { type: 'image/png' });
    const hugeImg = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(hugeImg, 'size', { value: 12 * 1024 * 1024 });

    const res = validateUploadFiles(
      [validJpg, validPdf, badExe, emptyFile, hugeImg],
      0
    );

    expect(res.validFiles).toHaveLength(2);
    expect(res.errors.length).toBeGreaterThanOrEqual(3);

    const capped = validateUploadFiles([validJpg], 20);
    expect(capped.validFiles).toHaveLength(0);
    expect(capped.errors[0]).toContain('20');
  });

  it('Đánh số lại trang chính xác sau khi xóa/đổi chỗ và phát hiện ảnh mờ bằng Laplacian', () => {
    const samplePages: UploadedSourcePage[] = [
      {
        id: 'p-a',
        pageNumber: 3,
        sourceFileName: 'a.jpg',
        sourceType: 'image',
        mimeType: 'image/jpeg',
        imageDataUrl: 'data:image/jpeg;base64,AAA',
        thumbnailDataUrl: 'data:image/jpeg;base64,AAA',
        width: 800,
        height: 1000,
        rotation: 0,
        blurScore: 100,
        isBlurryWarning: false,
        extractionMode: 'vision',
        contentHash: 'h1',
        byteSize: 100,
      },
      {
        id: 'p-b',
        pageNumber: 1,
        sourceFileName: 'b.jpg',
        sourceType: 'image',
        mimeType: 'image/jpeg',
        imageDataUrl: 'data:image/jpeg;base64,BBB',
        thumbnailDataUrl: 'data:image/jpeg;base64,BBB',
        width: 800,
        height: 1000,
        rotation: 0,
        blurScore: 100,
        isBlurryWarning: false,
        extractionMode: 'vision',
        contentHash: 'h2',
        byteSize: 100,
      },
    ];
    const reindexed = reindexPages(samplePages);
    expect(reindexed.map((p) => p.pageNumber)).toEqual([1, 2]);

    // Ảnh phẳng đồng nhất -> độ nét = 0 (< ngưỡng cảnh báo mờ)
    const w = 12;
    const h = 12;
    const blurryPixels = new Uint8ClampedArray(w * h * 4).fill(180);
    const blurryScore = computeBlurScoreFromImageData(blurryPixels, w, h);
    expect(blurryScore).toBeLessThan(10);

    // Ảnh có chữ sắc nét (xen kẽ đen trắng) -> độ nét cao
    const sharpPixels = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const val = (x + y) % 2 === 0 ? 255 : 0;
        const idx = (y * w + x) * 4;
        sharpPixels[idx] = val;
        sharpPixels[idx + 1] = val;
        sharpPixels[idx + 2] = val;
        sharpPixels[idx + 3] = 255;
      }
    }
    const sharpScore = computeBlurScoreFromImageData(sharpPixels, w, h);
    expect(sharpScore).toBeGreaterThan(500);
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

    // Lưu, khôi phục và xóa bản nháp AI trên v3
    const draft = createEmptyAiDraft();
    draft.step = 2;
    draft.config.quizTitle = 'Bản nháp bài học mới';
    const saveRes = await saveAiDraft(draft, upgradedDb);
    expect(saveRes.saved).toBe(true);

    const restored = await loadAiDraft(upgradedDb);
    expect(restored?.step).toBe(2);
    expect(restored?.config.quizTitle).toBe('Bản nháp bài học mới');

    await deleteAiDraft(upgradedDb);
    expect(await loadAiDraft(upgradedDb)).toBeNull();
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
});
