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
      imageUrl: '',
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer: normalizedCorrect,
      explanation,
      bibleVerse,
      difficulty,
      points,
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
      questions: quiz.questions.map((q) => ({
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
