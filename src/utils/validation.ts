import { z } from 'zod';
import { AgeGroup, DifficultyLevel, OptionKey } from '@/types/quiz';

export const optionKeySchema = z.enum(['A', 'B', 'C', 'D'], {
  errorMap: () => ({ message: 'Vui lòng chọn đáp án đúng là A, B, C hoặc D' }),
});

export const difficultySchema = z.enum(['Dễ', 'Trung bình', 'Khó'], {
  errorMap: () => ({ message: 'Độ khó phải là Dễ, Trung bình hoặc Khó' }),
});

export const ageGroupSchema = z.enum([
  '7–8 tuổi (Khai tâm)',
  '8–9 tuổi (Rước lễ)',
  '9–10 tuổi (Thêm sức)',
  '7–10 tuổi (Chung)',
]);

export const quizAiMetaSchema = z
  .object({
    createdFromAi: z.boolean(),
    sourceDocumentNames: z.array(z.string()).optional(),
    modelUsed: z.string().optional(),
    generatedAt: z.string(),
  })
  .optional();

export const questionAiSourceSchema = z
  .object({
    lessonNumber: z.number().int().min(1).max(99).optional(),
    sourceSlide: z.number().int().min(1).max(999).optional(),
    sourcePage: z.number().int().min(0).optional(),
    sourceExcerpt: z.string().max(600).optional(),
    sourceBlockId: z.string().max(80).optional(),
    reviewStatus: z.enum(['verified', 'needs_review', 'manual']).optional(),
    aiGenerated: z.boolean().optional(),
    manuallyEdited: z.boolean().optional(),
    evidenceVerified: z.boolean().optional(),
  })
  .optional();

export const quizMetadataSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Tên bộ câu hỏi phải có ít nhất 3 ký tự')
    .max(120, 'Tên bộ câu hỏi không quá 120 ký tự'),
  description: z
    .string()
    .trim()
    .max(500, 'Mô tả không quá 500 ký tự')
    .optional()
    .default(''),
  category: z
    .string()
    .trim()
    .min(2, 'Vui lòng chọn hoặc nhập chủ đề giáo lý'),
  coverImage: z.string().optional().default(''),
  recommendedAge: ageGroupSchema.default('7–10 tuổi (Chung)'),
  difficulty: difficultySchema.default('Dễ'),
  aiGeneratedMeta: quizAiMetaSchema,
});

export const questionSchema = z.object({
  content: z
    .string()
    .trim()
    .min(5, 'Nội dung câu hỏi phải có ít nhất 5 ký tự')
    .max(500, 'Nội dung câu hỏi không quá 500 ký tự'),
  imageUrl: z.string().optional().default(''),
  optionA: z
    .string()
    .trim()
    .min(1, 'Đáp án A không được để trống')
    .max(200, 'Đáp án A không quá 200 ký tự'),
  optionB: z
    .string()
    .trim()
    .min(1, 'Đáp án B không được để trống')
    .max(200, 'Đáp án B không quá 200 ký tự'),
  optionC: z
    .string()
    .trim()
    .min(1, 'Đáp án C không được để trống')
    .max(200, 'Đáp án C không quá 200 ký tự'),
  optionD: z
    .string()
    .trim()
    .min(1, 'Đáp án D không được để trống')
    .max(200, 'Đáp án D không quá 200 ký tự'),
  correctAnswer: optionKeySchema,
  explanation: z.string().trim().max(600, 'Lời giải thích không quá 600 ký tự').optional().default(''),
  bibleVerse: z.string().trim().max(250, 'Trích dẫn không quá 250 ký tự').optional().default(''),
  difficulty: difficultySchema.default('Dễ'),
  points: z.coerce.number().int().min(1, 'Điểm tối thiểu là 1').max(100, 'Điểm tối đa là 100').default(10),
  category: z.string().trim().max(120).optional(),
  aiSource: questionAiSourceSchema,
});

export type QuizMetadataFormValues = z.infer<typeof quizMetadataSchema>;
export type QuestionFormValues = z.infer<typeof questionSchema>;

export function validateQuestionInput(input: Partial<QuestionFormValues>): {
  valid: boolean;
  errors: Record<string, string>;
  data?: QuestionFormValues;
} {
  const result = questionSchema.safeParse(input);
  if (result.success) {
    return { valid: true, errors: {}, data: result.data };
  }
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path.join('.') || 'root';
    if (!errors[path]) {
      errors[path] = issue.message;
    }
  }
  return { valid: false, errors };
}

export function normalizeOptionKey(raw: unknown): OptionKey | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'A' || cleaned === 'B' || cleaned === 'C' || cleaned === 'D') {
    return cleaned;
  }
  if (cleaned.startsWith('OPTION')) {
    const last = cleaned.replace('OPTION', '').trim();
    if (last === 'A' || last === 'B' || last === 'C' || last === 'D') {
      return last;
    }
  }
  if (cleaned.startsWith('ĐÁP ÁN')) {
    const last = cleaned.replace('ĐÁP ÁN', '').trim();
    if (last === 'A' || last === 'B' || last === 'C' || last === 'D') {
      return last;
    }
  }
  return null;
}

export function normalizeDifficulty(raw: unknown): DifficultyLevel {
  if (typeof raw !== 'string') return 'Dễ';
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'khó' || cleaned === 'kho' || cleaned === 'hard') return 'Khó';
  if (cleaned === 'trung bình' || cleaned === 'trung binh' || cleaned === 'medium' || cleaned === 'tb') {
    return 'Trung bình';
  }
  return 'Dễ';
}

export function normalizeAgeGroup(raw: unknown): AgeGroup {
  if (typeof raw !== 'string') return '7–10 tuổi (Chung)';
  if (raw.includes('7–8')) return '7–8 tuổi (Khai tâm)';
  if (raw.includes('8–9')) return '8–9 tuổi (Rước lễ)';
  if (raw.includes('9–10')) return '9–10 tuổi (Thêm sức)';
  return '7–10 tuổi (Chung)';
}
