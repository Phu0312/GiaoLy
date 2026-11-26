import * as XLSX from 'xlsx';
import {
  QuizWithQuestions,
  ImportRowError,
  DifficultyLevel,
} from '@/types/quiz';
import {
  normalizeDifficulty,
  normalizeOptionKey,
  QuestionFormValues,
  validateQuestionInput,
} from '@/utils/validation';

export interface ExcelQuestionRow {
  Question?: string;
  OptionA?: string;
  OptionB?: string;
  OptionC?: string;
  OptionD?: string;
  CorrectAnswer?: string;
  Explanation?: string;
  Difficulty?: string;
  BibleVerse?: string;
  Points?: number | string;
  ImageUrl?: string;
  Category?: string;
  AiSource?: Record<string, unknown>;
}

export interface ParsedImportQuestionsResult {
  validQuestions: QuestionFormValues[];
  errors: ImportRowError[];
}

/**
 * Parses an array of raw objects (from Excel or JSON rows) and returns valid questions
 * along with detailed row-level validation errors (1-indexed for Excel row numbers).
 */
export function parseQuestionRows(
  rows: Record<string, unknown>[],
  headerRowOffset = 2
): ParsedImportQuestionsResult {
  const validQuestions: QuestionFormValues[] = [];
  const errors: ImportRowError[] = [];

  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push({
      row: 1,
      field: 'File',
      message: 'File không có dữ liệu câu hỏi nào.',
    });
    return { validQuestions, errors };
  }

  rows.forEach((rawRow, idx) => {
    const rowNumber = idx + headerRowOffset;

    const getVal = (keys: string[]): string => {
      for (const k of keys) {
        const foundKey = Object.keys(rawRow).find(
          (rk) => rk.trim().toLowerCase() === k.toLowerCase()
        );
        if (foundKey !== undefined && rawRow[foundKey] !== undefined && rawRow[foundKey] !== null) {
          return String(rawRow[foundKey]).trim();
        }
      }
      return '';
    };

    const content = getVal(['Question', 'Câu hỏi', 'CauHoi', 'Content', 'Nội dung']);
    const optionA = getVal(['OptionA', 'Đáp án A', 'DapAnA', 'A']);
    const optionB = getVal(['OptionB', 'Đáp án B', 'DapAnB', 'B']);
    const optionC = getVal(['OptionC', 'Đáp án C', 'DapAnC', 'C']);
    const optionD = getVal(['OptionD', 'Đáp án D', 'DapAnD', 'D']);
    const rawCorrect = getVal(['CorrectAnswer', 'Đáp án đúng', 'DapAnDung', 'Correct']);
    const explanation = getVal(['Explanation', 'Giải thích', 'GiaiThich', 'Lời giải thích']);
    const rawDifficulty = getVal(['Difficulty', 'Độ khó', 'DoKho']);
    const bibleVerse = getVal(['BibleVerse', 'Kinh Thánh', 'Trích dẫn', 'TrichDan']);
    const rawPoints = getVal(['Points', 'Điểm', 'Diem']);
    const imageUrl = getVal(['ImageUrl', 'imageUrl', 'Hình ảnh', 'HinhAnh']);
    const category = getVal(['Category', 'category', 'Chủ đề', 'ChuDe']);
    const rawAiSource =
      (rawRow.AiSource && typeof rawRow.AiSource === 'object'
        ? rawRow.AiSource
        : rawRow.aiSource && typeof rawRow.aiSource === 'object'
          ? rawRow.aiSource
          : undefined) as QuestionFormValues['aiSource'];

    // Skip completely empty rows
    if (!content && !optionA && !optionB && !optionC && !optionD && !rawCorrect) {
      return;
    }

    const normalizedCorrect = normalizeOptionKey(rawCorrect);
    if (!normalizedCorrect) {
      errors.push({
        row: rowNumber,
        field: 'CorrectAnswer',
        message: `Dòng ${rowNumber}: Cột CorrectAnswer ("${rawCorrect}") không hợp lệ. Phải là A, B, C hoặc D.`,
      });
      return;
    }

    const difficulty: DifficultyLevel = normalizeDifficulty(rawDifficulty);
    const points = rawPoints ? Math.max(1, Math.min(100, parseInt(rawPoints, 10) || 10)) : 10;

    const candidate: Partial<QuestionFormValues> = {
      content,
      imageUrl,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer: normalizedCorrect,
      explanation,
      bibleVerse,
      difficulty,
      points,
      ...(category ? { category } : {}),
      ...(rawAiSource ? { aiSource: rawAiSource } : {}),
    };

    const validation = validateQuestionInput(candidate);
    if (!validation.valid || !validation.data) {
      for (const [field, msg] of Object.entries(validation.errors)) {
        errors.push({
          row: rowNumber,
          field,
          message: `Dòng ${rowNumber}: ${msg}`,
        });
      }
      return;
    }

    validQuestions.push(validation.data);
  });

  return { validQuestions, errors };
}

/**
 * Reads an Excel (.xlsx / .xls) ArrayBuffer and parses questions.
 */
export function parseExcelBuffer(buffer: ArrayBuffer): ParsedImportQuestionsResult {
  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        validQuestions: [],
        errors: [{ row: 1, field: 'Sheet', message: 'File Excel không có trang tính (sheet) nào.' }],
      };
    }
    const worksheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });
    return parseQuestionRows(rows, 2);
  } catch (err) {
    return {
      validQuestions: [],
      errors: [
        {
          row: 1,
          field: 'File',
          message: `Không thể đọc file Excel: ${err instanceof Error ? err.message : 'Lỗi định dạng'}`,
        },
      ],
    };
  }
}

/**
 * Generates and downloads a sample Excel template with example Catholic Catechism questions.
 */
export function downloadExcelTemplate(): void {
  const sampleRows: ExcelQuestionRow[] = [
    {
      Question: 'Chúa Giêsu đã sinh ra tại thành phố nào?',
      OptionA: 'Thành Bêlem',
      OptionB: 'Thành Nadarét',
      OptionC: 'Thành Giêrusalem',
      OptionD: 'Thành Cana',
      CorrectAnswer: 'A',
      Explanation: 'Chúa Giêsu sinh ra trong hang đá nhỏ tại thành Bêlem.',
      Difficulty: 'Dễ',
      BibleVerse: 'Tin Mừng theo Thánh Luca 2, 4-7',
      Points: 10,
    },
    {
      Question: 'Chúa Giêsu đã chọn bao nhiêu Thánh Tông Đồ?',
      OptionA: '7 Tông Đồ',
      OptionB: '10 Tông Đồ',
      OptionC: '12 Tông Đồ',
      OptionD: '15 Tông Đồ',
      CorrectAnswer: 'C',
      Explanation: 'Chúa Giêsu đã gọi và chọn 12 Tông Đồ để ở với Người.',
      Difficulty: 'Dễ',
      BibleVerse: 'Tin Mừng theo Thánh Máccô 3, 14',
      Points: 10,
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet['!cols'] = [
    { wch: 45 }, // Question
    { wch: 22 }, // OptionA
    { wch: 22 }, // OptionB
    { wch: 22 }, // OptionC
    { wch: 22 }, // OptionD
    { wch: 15 }, // CorrectAnswer
    { wch: 40 }, // Explanation
    { wch: 14 }, // Difficulty
    { wch: 30 }, // BibleVerse
    { wch: 10 }, // Points
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'CauHoiGiaoLy');
  XLSX.writeFile(workbook, 'Mau_Cau_Hoi_Giao_Ly_LittleFaith.xlsx');
}

/**
 * Generates and downloads a sample JSON template with example Catholic Catechism questions.
 */
export function downloadJsonTemplate(): void {
  const now = new Date().toISOString();
  const samplePayload = {
    format: 'little-faith-quiz-v1',
    exportedAt: now,
    _fieldGuide: {
      recommendedAgeOptions: [
        '7–8 tuổi (Khai tâm)',
        '8–9 tuổi (Rước lễ)',
        '9–10 tuổi (Thêm sức)',
        '7–10 tuổi (Chung)',
      ],
      difficultyOptions: ['Dễ', 'Trung bình', 'Khó'],
      correctAnswerOptions: ['A', 'B', 'C', 'D'],
      categoryOptions: [
        'Thiên Chúa tạo dựng',
        'Chúa Giêsu',
        'Đức Mẹ Maria',
        'Các Thánh',
        'Kinh Thánh',
        'Mười Điều Răn',
        'Bảy Bí Tích',
        'Thánh lễ',
        'Các mùa phụng vụ',
        'Đời sống cầu nguyện',
        'Kiến thức giáo lý tổng hợp',
      ],
      reviewStatusOptions: ['verified', 'needs_review', 'manual'],
    },
    quiz: {
      id: 'quiz-mau-bai-21',
      title: 'Bộ câu hỏi Giáo lý mẫu – Bài 21: Tôn kính Danh Thiên Chúa',
      description: 'Điền thông tin bộ câu hỏi và danh sách câu hỏi theo mẫu đầy đủ này rồi chọn Nhập Excel / JSON.',
      category: 'Mười Điều Răn',
      coverImage: '',
      recommendedAge: '8–9 tuổi (Rước lễ)',
      difficulty: 'Dễ',
      questionCount: 3,
      isSample: false,
      aiGeneratedMeta: {
        createdFromAi: false,
        sourceDocumentNames: ['Bài 21: Điều răn thứ hai: Tôn kính Danh Thiên Chúa'],
        modelUsed: 'manual-template',
        generatedAt: now,
      },
      createdAt: now,
      updatedAt: now,
      questions: [
        {
          id: 'q-mau-1',
          quizId: 'quiz-mau-bai-21',
          orderIndex: 0,
          content: 'Điều răn thứ hai dạy chúng ta sự gì?',
          imageUrl: '',
          optionA: 'Tôn kính Danh Thiên Chúa',
          optionB: 'Giữ ngày Chúa Nhật',
          optionC: 'Thảo kính cha mẹ',
          optionD: 'Không làm chứng dối',
          correctAnswer: 'A',
          explanation: 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
          bibleVerse: 'Xh 20, 7',
          difficulty: 'Dễ',
          points: 10,
          category: 'Mười Điều Răn',
          aiSource: {
            lessonNumber: 21,
            sourceSlide: 1,
            sourcePage: 1,
            sourceBlockId: 'l1-b3',
            sourceExcerpt: 'H. Điều răn thứ hai dạy chúng ta sự gì? T. Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
            reviewStatus: 'manual',
            aiGenerated: false,
            manuallyEdited: true,
            evidenceVerified: true,
          },
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'q-mau-2',
          quizId: 'quiz-mau-bai-21',
          orderIndex: 1,
          content: 'Chúng ta phải tôn kính Danh Chúa như thế nào trong đời sống hằng ngày?',
          imageUrl: '',
          optionA: 'Chỉ nhắc Tên Chúa khi vào nhà thờ',
          optionB: 'Kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa',
          optionC: 'Không cần cầu nguyện mỗi ngày',
          optionD: 'Chỉ cầu nguyện vào các ngày lễ lớn',
          correctAnswer: 'B',
          explanation: 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa bằng lời nói và việc làm.',
          bibleVerse: 'Xh 20, 7',
          difficulty: 'Trung bình',
          points: 15,
          category: 'Mười Điều Răn',
          aiSource: {
            lessonNumber: 21,
            sourceSlide: 2,
            sourcePage: 1,
            sourceBlockId: 'l1-b4',
            sourceExcerpt: 'H. Chúng ta phải tôn kính Danh Chúa thế nào? T. Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
            reviewStatus: 'manual',
            aiGenerated: false,
            manuallyEdited: true,
            evidenceVerified: true,
          },
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'q-mau-3',
          quizId: 'quiz-mau-bai-21',
          orderIndex: 2,
          content: 'Khi lãnh nhận bí tích Rửa Tội, việc nhận tên thánh mang lại cho em ý nghĩa nào?',
          imageUrl: '',
          optionA: 'Để có thêm một tên gọi cho đẹp',
          optionB: 'Chỉ để ghi vào sổ gia đình',
          optionC: 'Chính thức có tên trong Hội Thánh, xin thánh bổn mạng chuyển cầu và noi gương nhân đức của Ngài',
          optionD: 'Không có ý nghĩa gì đặc biệt',
          correctAnswer: 'C',
          explanation: 'Việc nhận tên thánh rửa tội giúp ta chính thức có tên trong Hội Thánh và có thánh bổn mạng chuyển cầu, nêu gương nhân đức.',
          bibleVerse: 'Xh 20, 7',
          difficulty: 'Khó',
          points: 20,
          category: 'Bảy Bí Tích',
          aiSource: {
            lessonNumber: 21,
            sourceSlide: 3,
            sourcePage: 1,
            sourceBlockId: 'l1-b5',
            sourceExcerpt: 'Một là được chính thức có tên trong Hội Thánh. Hai là ta có ý xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài.',
            reviewStatus: 'manual',
            aiGenerated: false,
            manuallyEdited: true,
            evidenceVerified: true,
          },
          createdAt: now,
          updatedAt: now,
        },
      ],
    },
  };

  const blob = new Blob([JSON.stringify(samplePayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Mau_Cau_Hoi_Giao_Ly_LittleFaith.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports a QuizWithQuestions to an Excel (.xlsx) file.
 */
export function exportQuizToExcel(quiz: QuizWithQuestions): void {
  const rows: ExcelQuestionRow[] = quiz.questions.map((q) => ({
    Question: q.content,
    OptionA: q.optionA,
    OptionB: q.optionB,
    OptionC: q.optionC,
    OptionD: q.optionD,
    CorrectAnswer: q.correctAnswer,
    Explanation: q.explanation || '',
    Difficulty: q.difficulty,
    BibleVerse: q.bibleVerse || '',
    Points: q.points ?? 10,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 45 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 15 },
    { wch: 40 },
    { wch: 14 },
    { wch: 30 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'CauHoi');
  const safeName = quiz.title.replace(/[^a-zA-Z0-9\u00C0-\u1EF9\s_-]/g, '').trim() || 'Bo_Cau_Hoi';
  XLSX.writeFile(workbook, `${safeName}.xlsx`);
}

/**
 * Exports a QuizWithQuestions to a JSON file.
 */
export function exportQuizToJson(quiz: QuizWithQuestions): void {
  const payload = {
    format: 'little-faith-quiz-v1',
    exportedAt: new Date().toISOString(),
    quiz: {
      title: quiz.title,
      description: quiz.description,
      category: quiz.category,
      coverImage: quiz.coverImage,
      recommendedAge: quiz.recommendedAge,
      difficulty: quiz.difficulty,
      questions: quiz.questions.map((q, idx) => ({
        id: q.id,
        quizId: q.quizId,
        orderIndex: q.orderIndex ?? idx,
        content: q.content,
        imageUrl: q.imageUrl || '',
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        bibleVerse: q.bibleVerse || '',
        difficulty: q.difficulty,
        points: q.points ?? 10,
        category: q.category || quiz.category,
        ...(q.aiSource ? { aiSource: q.aiSource } : {}),
        createdAt: q.createdAt,
        updatedAt: q.updatedAt,
      })),
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = quiz.title.replace(/[^a-zA-Z0-9\u00C0-\u1EF9\s_-]/g, '').trim() || 'Bo_Cau_Hoi';
  link.href = url;
  link.download = `${safeName}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parses a JSON string representing either a full quiz export or an array of questions.
 */
export function parseQuizJsonString(jsonText: string): {
  metadata?: {
    title: string;
    description: string;
    category: string;
    recommendedAge?: string;
    difficulty?: string;
  };
  questionsResult: ParsedImportQuestionsResult;
} {
  try {
    const parsed = JSON.parse(jsonText);

    // Format 1: { quiz: { title, ..., questions: [...] } }
    const quizObj = parsed.quiz || parsed;
    const rawQuestions = Array.isArray(parsed)
      ? parsed
      : Array.isArray(quizObj.questions)
        ? quizObj.questions
        : [];

    const normalizedRows = rawQuestions.map((q: Record<string, unknown>) => ({
      Question: q.content ?? q.Question ?? '',
      OptionA: q.optionA ?? q.OptionA ?? '',
      OptionB: q.optionB ?? q.OptionB ?? '',
      OptionC: q.optionC ?? q.OptionC ?? '',
      OptionD: q.optionD ?? q.OptionD ?? '',
      CorrectAnswer: q.correctAnswer ?? q.CorrectAnswer ?? '',
      Explanation: q.explanation ?? q.Explanation ?? '',
      Difficulty: q.difficulty ?? q.Difficulty ?? 'Dễ',
      BibleVerse: q.bibleVerse ?? q.BibleVerse ?? '',
      Points: q.points ?? q.Points ?? 10,
      ImageUrl: q.imageUrl ?? q.ImageUrl ?? '',
      Category: q.category ?? q.Category ?? '',
      AiSource:
        q.aiSource && typeof q.aiSource === 'object'
          ? (q.aiSource as Record<string, unknown>)
          : undefined,
    }));

    const questionsResult = parseQuestionRows(normalizedRows, 1);

    const metadata =
      quizObj && typeof quizObj.title === 'string'
        ? {
            title: quizObj.title,
            description: quizObj.description || '',
            category: quizObj.category || 'Kiến thức giáo lý tổng hợp',
            recommendedAge: quizObj.recommendedAge,
            difficulty: quizObj.difficulty,
          }
        : undefined;

    return { metadata, questionsResult };
  } catch (err) {
    return {
      questionsResult: {
        validQuestions: [],
        errors: [
          {
            row: 1,
            field: 'JSON',
            message: `File JSON không hợp lệ: ${err instanceof Error ? err.message : 'Lỗi cú pháp JSON'}`,
          },
        ],
      },
    };
  }
}
