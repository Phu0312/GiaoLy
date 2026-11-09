import { create } from 'zustand';
import { Quiz, QuizWithQuestions } from '@/types/quiz';
import { quizService } from '@/services/quizService';
import { ensureDatabaseSeeded, restoreSampleQuizzes } from '@/database/db';
import { QuizMetadataFormValues, QuestionFormValues } from '@/utils/validation';

interface QuizState {
  quizzes: Quiz[];
  categories: string[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  selectedCategory: string;

  // Actions
  initialize: () => Promise<void>;
  refreshQuizzes: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string) => void;
  getQuizWithQuestions: (quizId: string) => Promise<QuizWithQuestions | null>;
  createQuiz: (
    metadata: QuizMetadataFormValues,
    questions: QuestionFormValues[]
  ) => Promise<QuizWithQuestions>;
  saveQuizWithQuestions: (
    quizId: string,
    metadata: QuizMetadataFormValues,
    questions: (QuestionFormValues & { id?: string })[]
  ) => Promise<QuizWithQuestions>;
  duplicateQuiz: (quizId: string) => Promise<QuizWithQuestions>;
  deleteQuiz: (quizId: string) => Promise<void>;
  addCustomCategory: (name: string) => Promise<string>;
  restoreSamples: () => Promise<void>;
}

export const useQuizStore = create<QuizState>((set, get) => ({
  quizzes: [],
  categories: [],
  isLoading: true,
  error: null,
  searchQuery: '',
  selectedCategory: 'Tất cả',

  initialize: async () => {
    set({ isLoading: true, error: null });
    try {
      await ensureDatabaseSeeded();
      const [quizzes, categories] = await Promise.all([
        quizService.getAllQuizzes(),
        quizService.getAllCategories(),
      ]);
      set({ quizzes, categories, isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Không thể tải dữ liệu bộ câu hỏi',
        isLoading: false,
      });
    }
  },

  refreshQuizzes: async () => {
    try {
      const [quizzes, categories] = await Promise.all([
        quizService.getAllQuizzes(),
        quizService.getAllCategories(),
      ]);
      set({ quizzes, categories, error: null });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Không thể làm mới danh sách',
      });
    }
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),

  getQuizWithQuestions: async (quizId) => {
    return quizService.getQuizById(quizId);
  },

  createQuiz: async (metadata, questions) => {
    const created = await quizService.createQuiz(metadata, questions);
    await get().refreshQuizzes();
    return created;
  },

  saveQuizWithQuestions: async (quizId, metadata, questions) => {
    const saved = await quizService.saveQuizWithQuestions(quizId, metadata, questions);
    await get().refreshQuizzes();
    return saved;
  },

  duplicateQuiz: async (quizId) => {
    const duplicated = await quizService.duplicateQuiz(quizId);
    await get().refreshQuizzes();
    return duplicated;
  },

  deleteQuiz: async (quizId) => {
    await quizService.deleteQuiz(quizId);
    await get().refreshQuizzes();
  },

  addCustomCategory: async (name) => {
    const added = await quizService.addCustomCategory(name);
    const categories = await quizService.getAllCategories();
    set({ categories });
    return added;
  },

  restoreSamples: async () => {
    set({ isLoading: true });
    try {
      await restoreSampleQuizzes();
      await get().refreshQuizzes();
    } finally {
      set({ isLoading: false });
    }
  },
}));
