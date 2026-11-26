import React from 'react';
import {
  Plus,
  Play,
  ArrowRight,
  History,
  BookOpen,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Quiz, SavedGameSession } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { QuizCard } from '@/features/quiz-management/QuizCard';

interface DashboardPageProps {
  quizzes: Quiz[];
  isLoading: boolean;
  savedSession: SavedGameSession | null;
  onCreateNew: () => void;
  onCreateLesson: () => void;
  onOpenLessons: () => void;
  onOpenAiWizard: () => void;
  onOpenGamesHub: (quiz?: Quiz) => void;
  onOpenAllQuizzes: () => void;
  onPlayQuiz: (quiz: Quiz) => void;
  onChooseGameMode: (quiz: Quiz) => void;
  onEditQuiz: (quiz: Quiz) => void;
  onDuplicateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quiz: Quiz) => void;
  onExportExcel: (quiz: Quiz) => void;
  onExportJson: (quiz: Quiz) => void;
  onRestoreSamples: () => void;
  onResumeSavedSession: () => void;
  onDiscardSavedSession: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  quizzes,
  isLoading,
  savedSession,
  onCreateNew,
  onCreateLesson,
  onOpenLessons,
  onOpenAiWizard,
  onOpenGamesHub,
  onOpenAllQuizzes,
  onPlayQuiz,
  onChooseGameMode,
  onEditQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onExportExcel,
  onExportJson,
  onRestoreSamples,
  onResumeSavedSession,
  onDiscardSavedSession,
}) => {
  const visibleQuizzes = quizzes.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 1. Focused Action Header (Zero duplicate navigation buttons) */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Chào mừng Giáo lý viên
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Soạn bài học, dùng AI tạo câu hỏi hoặc PowerPoint và tổ chức đố vui ABCD cho thiếu nhi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={onCreateLesson}
          >
            <Plus className="w-4 h-4" />
            Tạo bài học
          </Button>
          <Button
            type="button"
            variant="pastelBlue"
            size="default"
            data-testid="open-ai-wizard-btn"
            onClick={onOpenAiWizard}
          >
            <Sparkles className="w-4 h-4" />
            Chọn bài tạo câu hỏi / Slide AI
          </Button>
        </div>
      </section>

      {/* 2. Saved Game Session Recovery Banner (shown only when an interrupted session exists) */}
      {savedSession && (
        <section className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800 border border-amber-200">
              <History className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Phiên chơi đang dang dở
              </p>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {savedSession.quizTitle} — Câu {savedSession.currentIndex + 1}/
                {savedSession.playableQuestions.length}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onDiscardSavedSession}
            >
              Bỏ qua
            </Button>
            <Button
              type="button"
              variant="emerald"
              size="sm"
              onClick={onResumeSavedSession}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Tiếp tục chơi
            </Button>
          </div>
        </section>
      )}

      {/* 3. Danh sách bộ câu hỏi */}
      <section aria-labelledby="quiz-list-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2
              id="quiz-list-heading"
              className="text-lg font-bold text-slate-900"
            >
              Bộ câu hỏi của tôi
            </h2>
            <Badge variant="neutral">{quizzes.length}</Badge>
          </div>

          {quizzes.length > 0 && (
            <button
              type="button"
              onClick={onOpenAllQuizzes}
              className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>Xem tất cả & Tìm kiếm</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-xl border border-slate-200 bg-white p-4 animate-pulse space-y-3"
              >
                <div className="h-32 rounded-lg bg-slate-100" />
                <div className="h-4 w-3/4 rounded bg-slate-100" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : visibleQuizzes.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Chưa có bộ câu hỏi nào"
            description="Tạo bộ câu hỏi mới trực tiếp trên trang web hoặc khôi phục 3 bộ câu hỏi mẫu mặc định."
            action={
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onRestoreSamples}
                >
                  <RotateCcw className="w-4 h-4" />
                  Khôi phục 3 bộ mẫu
                </Button>
                <Button type="button" variant="default" onClick={onCreateNew}>
                  <Plus className="w-4 h-4" />
                  Tạo bộ câu hỏi mới
                </Button>
              </>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                onPlay={onPlayQuiz}
                onChooseGameMode={onChooseGameMode}
                onEdit={onEditQuiz}
                onDuplicate={onDuplicateQuiz}
                onDeleteRequest={onDeleteQuiz}
                onExportExcel={onExportExcel}
                onExportJson={onExportJson}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
