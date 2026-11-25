import React from 'react';
import {
  Plus,
  Play,
  Edit3,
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
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';

interface DashboardPageProps {
  quizzes: Quiz[];
  isLoading: boolean;
  savedSession: SavedGameSession | null;
  onCreateNew: () => void;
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
  const recentQuiz = quizzes[0] ?? null;
  const visibleQuizzes = quizzes.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* 1. Focused Action Header (Zero KPI clutter, 2 non-duplicated primary actions) */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Chào mừng Giáo lý viên
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Soạn bộ câu hỏi và tổ chức trò chơi giáo lý trực quan cho thiếu nhi 7–10 tuổi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="pastelBlue"
            size="default"
            data-testid="open-ai-wizard-btn"
            onClick={onOpenAiWizard}
          >
            <Sparkles className="w-4 h-4" />
            Tạo bằng AI
          </Button>
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={onCreateNew}
          >
            <Plus className="w-4 h-4" />
            Tạo bộ câu hỏi mới
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={() => onOpenGamesHub(recentQuiz ?? undefined)}
          >
            <Play className="w-4 h-4 fill-current" />
            Chơi ngay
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

      {/* 3. Tiếp tục bộ câu hỏi gần đây */}
      {!isLoading && recentQuiz && (
        <section aria-labelledby="recent-quiz-heading" className="space-y-3">
          <h2
            id="recent-quiz-heading"
            className="text-sm font-semibold uppercase tracking-wider text-slate-500"
          >
            Tiếp tục gần đây
          </h2>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={recentQuiz.coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd}
                alt={recentQuiz.title}
                className="h-20 w-28 sm:h-24 sm:w-36 shrink-0 rounded-xl object-cover border border-slate-200 bg-slate-100"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{recentQuiz.category}</Badge>
                  <span className="text-xs font-medium text-slate-500">
                    {recentQuiz.questionCount} câu hỏi
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 truncate">
                  {recentQuiz.title}
                </h3>
                {recentQuiz.description && (
                  <p className="text-xs sm:text-sm text-slate-500 line-clamp-1">
                    {recentQuiz.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditQuiz(recentQuiz)}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Chỉnh sửa
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => onChooseGameMode(recentQuiz)}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Chọn trò chơi
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* 4. Danh sách bộ câu hỏi */}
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
