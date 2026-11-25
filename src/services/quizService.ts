import { db, LittleFaithDatabase } from '@/database/db';
import {
  Quiz,
  Question,
  QuizWithQuestions,
  DEFAULT_CATEGORIES,
} from '@/types/quiz';
import { QuizMetadataFormValues, QuestionFormValues, validateQuestionInput } from '@/utils/validation';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Service layer for Quiz & Question CRUD operations.
 * Designed with clean async methods so it can be easily connected to a
 * Spring Boot REST API + MySQL backend in future versions.
 */
export class QuizService {
  constructor(private database: LittleFaithDatabase = db) {}

  async getAllQuizzes(): Promise<Quiz[]> {
    const quizzes = await this.database.quizzes.toArray();
    return quizzes.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getQuizById(quizId: string): Promise<QuizWithQuestions | null> {
    const quiz = await this.database.quizzes.get(quizId);
    if (!quiz) return null;

    const questions = await this.database.questions
      .where('quizId')
      .equals(quizId)
      .toArray();

    questions.sort((a, b) => a.orderIndex - b.orderIndex);

    return {
      ...quiz,
      questionCount: questions.length,
      questions,
    };
  }

  async createQuiz(
    metadata: QuizMetadataFormValues,
    initialQuestions: QuestionFormValues[] = []
  ): Promise<QuizWithQuestions> {
    const parsedMeta = {
      title: metadata.title.trim(),
      description: (metadata.description ?? '').trim(),
      category: metadata.category.trim(),
      coverImage: metadata.coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd,
      recommendedAge: metadata.recommendedAge || '7–10 tuổi (Chung)',
      difficulty: metadata.difficulty || 'Dễ',
      ...(metadata.aiGeneratedMeta
        ? { aiGeneratedMeta: metadata.aiGeneratedMeta }
        : {}),
    };

    if (!parsedMeta.title) {
      throw new Error('Tên bộ câu hỏi không được để trống');
    }

    // Validate all initial questions
    for (let i = 0; i < initialQuestions.length; i++) {
      const check = validateQuestionInput(initialQuestions[i]);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0];
        throw new Error(`Câu hỏi ${i + 1} không hợp lệ: ${firstErr}`);
      }
    }

    const now = new Date().toISOString();
    const quizId = generateId('quiz');

    const newQuestions: Question[] = initialQuestions.map((q, idx) => ({
      id: generateId('question'),
      quizId,
      orderIndex: idx,
      content: q.content.trim(),
      imageUrl: q.imageUrl?.trim() || '',
      optionA: q.optionA.trim(),
      optionB: q.optionB.trim(),
      optionC: q.optionC.trim(),
      optionD: q.optionD.trim(),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation?.trim() || '',
      bibleVerse: q.bibleVerse?.trim() || '',
      difficulty: q.difficulty || 'Dễ',
      points: Number(q.points) || 10,
      ...(q.category?.trim() ? { category: q.category.trim() } : {}),
      ...(q.aiSource ? { aiSource: q.aiSource } : {}),
      createdAt: now,
      updatedAt: now,
    }));

    const newQuiz: Quiz = {
      id: quizId,
      ...parsedMeta,
      questionCount: newQuestions.length,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.quizzes.add(newQuiz);
      if (newQuestions.length > 0) {
        await this.database.questions.bulkAdd(newQuestions);
      }
    });

    return {
      ...newQuiz,
      questions: newQuestions,
    };
  }

  async updateQuizMetadata(
    quizId: string,
    metadata: Partial<QuizMetadataFormValues>
  ): Promise<Quiz> {
    const existing = await this.database.quizzes.get(quizId);
    if (!existing) {
      throw new Error('Không tìm thấy bộ câu hỏi');
    }

    const updated: Quiz = {
      ...existing,
      title: metadata.title !== undefined ? metadata.title.trim() : existing.title,
      description:
        metadata.description !== undefined ? metadata.description.trim() : existing.description,
      category: metadata.category !== undefined ? metadata.category.trim() : existing.category,
      coverImage:
        metadata.coverImage !== undefined ? metadata.coverImage : existing.coverImage,
      recommendedAge: metadata.recommendedAge ?? existing.recommendedAge,
      difficulty: metadata.difficulty ?? existing.difficulty,
      updatedAt: new Date().toISOString(),
    };

    await this.database.quizzes.put(updated);
    return updated;
  }

  async saveQuizWithQuestions(
    quizId: string,
    metadata: QuizMetadataFormValues,
    questionsInput: (QuestionFormValues & { id?: string })[]
  ): Promise<QuizWithQuestions> {
    // Validate every question strictly before saving
    for (let i = 0; i < questionsInput.length; i++) {
      const check = validateQuestionInput(questionsInput[i]);
      if (!check.valid) {
        const firstErr = Object.values(check.errors)[0];
        throw new Error(`Câu số ${i + 1}: ${firstErr}`);
      }
    }

    const now = new Date().toISOString();
    const existing = await this.database.quizzes.get(quizId);

    const quizRecord: Quiz = {
      id: quizId,
      title: metadata.title.trim(),
      description: (metadata.description ?? '').trim(),
      category: metadata.category.trim(),
      coverImage:
        metadata.coverImage || existing?.coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd,
      recommendedAge: metadata.recommendedAge || '7–10 tuổi (Chung)',
      difficulty: metadata.difficulty || 'Dễ',
      questionCount: questionsInput.length,
      isSample: existing?.isSample ?? false,
      ...(metadata.aiGeneratedMeta || existing?.aiGeneratedMeta
        ? {
            aiGeneratedMeta:
              metadata.aiGeneratedMeta ?? existing?.aiGeneratedMeta,
          }
        : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const questionRecords: Question[] = questionsInput.map((q, index) => ({
      id: q.id && q.id.trim() !== '' ? q.id : generateId('question'),
      quizId,
      orderIndex: index,
      content: q.content.trim(),
      imageUrl: q.imageUrl?.trim() || '',
      optionA: q.optionA.trim(),
      optionB: q.optionB.trim(),
      optionC: q.optionC.trim(),
      optionD: q.optionD.trim(),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation?.trim() || '',
      bibleVerse: q.bibleVerse?.trim() || '',
      difficulty: q.difficulty || 'Dễ',
      points: Number(q.points) || 10,
      ...(q.category?.trim() ? { category: q.category.trim() } : {}),
      ...(q.aiSource ? { aiSource: q.aiSource } : {}),
      createdAt: now,
      updatedAt: now,
    }));

    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.quizzes.put(quizRecord);
      await this.database.questions.where('quizId').equals(quizId).delete();
      if (questionRecords.length > 0) {
        await this.database.questions.bulkAdd(questionRecords);
      }
    });

    return {
      ...quizRecord,
      questions: questionRecords,
    };
  }

  async addQuestion(quizId: string, input: QuestionFormValues): Promise<Question> {
    const check = validateQuestionInput(input);
    if (!check.valid || !check.data) {
      const firstErr = Object.values(check.errors)[0] || 'Dữ liệu câu hỏi không hợp lệ';
      throw new Error(firstErr);
    }

    const existingQuestions = await this.database.questions
      .where('quizId')
      .equals(quizId)
      .toArray();

    const now = new Date().toISOString();
    const newQuestion: Question = {
      id: generateId('question'),
      quizId,
      orderIndex: existingQuestions.length,
      content: check.data.content,
      imageUrl: check.data.imageUrl || '',
      optionA: check.data.optionA,
      optionB: check.data.optionB,
      optionC: check.data.optionC,
      optionD: check.data.optionD,
      correctAnswer: check.data.correctAnswer,
      explanation: check.data.explanation || '',
      bibleVerse: check.data.bibleVerse || '',
      difficulty: check.data.difficulty,
      points: check.data.points,
      ...(check.data.category ? { category: check.data.category } : {}),
      ...(check.data.aiSource ? { aiSource: check.data.aiSource } : {}),
      createdAt: now,
      updatedAt: now,
    };

    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.questions.add(newQuestion);
      const quiz = await this.database.quizzes.get(quizId);
      if (quiz) {
        await this.database.quizzes.put({
          ...quiz,
          questionCount: existingQuestions.length + 1,
          updatedAt: now,
        });
      }
    });

    return newQuestion;
  }

  async updateQuestion(questionId: string, input: QuestionFormValues): Promise<Question> {
    const check = validateQuestionInput(input);
    if (!check.valid || !check.data) {
      const firstErr = Object.values(check.errors)[0] || 'Dữ liệu câu hỏi không hợp lệ';
      throw new Error(firstErr);
    }

    const existing = await this.database.questions.get(questionId);
    if (!existing) {
      throw new Error('Không tìm thấy câu hỏi cần sửa');
    }

    const now = new Date().toISOString();
    const updated: Question = {
      ...existing,
      content: check.data.content,
      imageUrl: check.data.imageUrl || '',
      optionA: check.data.optionA,
      optionB: check.data.optionB,
      optionC: check.data.optionC,
      optionD: check.data.optionD,
      correctAnswer: check.data.correctAnswer,
      explanation: check.data.explanation || '',
      bibleVerse: check.data.bibleVerse || '',
      difficulty: check.data.difficulty,
      points: check.data.points,
      ...(check.data.category !== undefined
        ? { category: check.data.category }
        : existing.category
          ? { category: existing.category }
          : {}),
      ...(check.data.aiSource !== undefined
        ? { aiSource: check.data.aiSource }
        : existing.aiSource
          ? { aiSource: existing.aiSource }
          : {}),
      updatedAt: now,
    };

    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.questions.put(updated);
      const quiz = await this.database.quizzes.get(existing.quizId);
      if (quiz) {
        await this.database.quizzes.put({ ...quiz, updatedAt: now });
      }
    });

    return updated;
  }

  async deleteQuestion(questionId: string): Promise<void> {
    const existing = await this.database.questions.get(questionId);
    if (!existing) return;

    const now = new Date().toISOString();
    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.questions.delete(questionId);
      const remaining = await this.database.questions
        .where('quizId')
        .equals(existing.quizId)
        .toArray();
      remaining.sort((a, b) => a.orderIndex - b.orderIndex);

      for (let i = 0; i < remaining.length; i++) {
        if (remaining[i].orderIndex !== i) {
          await this.database.questions.put({ ...remaining[i], orderIndex: i });
        }
      }

      const quiz = await this.database.quizzes.get(existing.quizId);
      if (quiz) {
        await this.database.quizzes.put({
          ...quiz,
          questionCount: remaining.length,
          updatedAt: now,
        });
      }
    });
  }

  async duplicateQuiz(quizId: string): Promise<QuizWithQuestions> {
    const source = await this.getQuizById(quizId);
    if (!source) {
      throw new Error('Không tìm thấy bộ câu hỏi để nhân bản');
    }

    return this.createQuiz(
      {
        title: `${source.title} (Bản sao)`,
        description: source.description,
        category: source.category,
        coverImage: source.coverImage || '',
        recommendedAge: source.recommendedAge,
        difficulty: source.difficulty,
      },
      source.questions.map((q) => ({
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
        points: q.points,
        ...(q.category ? { category: q.category } : {}),
        ...(q.aiSource ? { aiSource: q.aiSource } : {}),
      }))
    );
  }

  async deleteQuiz(quizId: string): Promise<void> {
    await this.database.transaction('rw', this.database.quizzes, this.database.questions, async () => {
      await this.database.questions.where('quizId').equals(quizId).delete();
      await this.database.quizzes.delete(quizId);
    });
  }

  async getAllCategories(): Promise<string[]> {
    const custom = await this.database.customCategories.toArray();
    const customNames = custom.map((c) => c.name);
    const all = Array.from(new Set([...DEFAULT_CATEGORIES, ...customNames]));
    return all;
  }

  async addCustomCategory(name: string): Promise<string> {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Tên chủ đề không được để trống');
    const existing = await this.database.customCategories
      .where('name')
      .equals(trimmed)
      .first();
    if (!existing && !DEFAULT_CATEGORIES.includes(trimmed as any)) {
      await this.database.customCategories.put({
        id: generateId('cat'),
        name: trimmed,
        createdAt: new Date().toISOString(),
      });
    }
    return trimmed;
  }
}

export const quizService = new QuizService();
