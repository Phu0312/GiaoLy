import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  History,
  Library,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Quiz, SavedGameSession } from '@/types/quiz';
import { Lesson } from '@/types/lesson';
import { lessonService } from '@/services/lessonService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { StorybookOrnament } from '@/components/FaithDecorations';
import { QuizCard } from '@/features/quiz-management/QuizCard';

interface DashboardPageProps {
  quizzes: Quiz[];
  isLoading: boolean;
  savedSession: SavedGameSession | null;
  onCreateNew: () => void;
  onCreateLesson: () => void;
  onOpenLessons: () => void;
  onOpenAiWizard: () => void;
  onOpenSlides: (lessons?: Lesson[]) => void;
  onGenerateQuestionsFromLesson: (lesson: Lesson) => void;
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
  onOpenSlides,
  onGenerateQuestionsFromLesson,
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
  const [recentLessons, setRecentLessons] = useState<Lesson[]>([]);

  useEffect(() => {
    let active = true;
    void lessonService
      .list()
      .then((items) => {
        if (!active) return;
        const sorted = [...items].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        setRecentLessons(sorted.slice(0, 4));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const recentQuizzes = quizzes.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* 1. Classic Catholic Storybook Welcome Banner — Two Clear Primary Actions */}
      <section className="rounded-3xl border border-[#E2CEB2] bg-[#F5E9D5]/70 px-5 py-7 sm:px-8 sm:py-9 text-center shadow-storybook">
        <StorybookOrnament className="mb-3" />
        <h1 className="sb-display">Bé Vui Học Giáo Lý</h1>
        <p className="mt-2 text-sm sm:text-base font-medium text-[#5B4636]">
          Cùng chuẩn bị những giờ học giáo lý thật vui!
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            variant="default"
            size="lg"
            data-testid="open-ai-wizard-btn"
            onClick={onOpenAiWizard}
          >
            <Library className="w-4 h-4 text-[#F5DE9B]" />
            Thư viện bài học
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCreateNew}
          >
            <Plus className="w-4 h-4 text-[#9A7438]" />
            Tạo bộ câu hỏi
          </Button>
        </div>
      </section>

      {/* 2. Interrupted Game Session Recovery Banner (only when present) */}
      {savedSession && (
        <section className="rounded-2xl border border-[#DFC06B] bg-[#F5DE9B]/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFCF7] text-[#8A5A19] border border-[#DFC06B]">
              <History className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7A5416]">
                Phiên chơi đang dang dở
              </p>
              <h2 className="text-sm sm:text-base font-bold text-[#3D2C1E]">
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

      {/* 3. Recent Lessons + Quick AI PowerPoint Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-labelledby="recent-lessons-heading"
          className="lg:col-span-8 sb-card p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-lessons-heading" className="sb-h2">
              Bài học gần đây
            </h2>
            <button
              type="button"
              onClick={onOpenLessons}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#5B4636] hover:text-[#3D2C1E]"
            >
              <span>Mở thư viện</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {recentLessons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DECBB2] bg-[#FFF9EE]/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[#7A6352]">
                Chưa có bài học nào đã lưu. Hãy thêm bài học để tạo câu hỏi và bài trình chiếu.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCreateLesson}
              >
                <Plus className="w-4 h-4" />
                Soạn bài mới
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE3D2]">
              {recentLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#3D2C1E] truncate">
                      Bài {lesson.number}: {lesson.title}
                    </p>
                    <p className="text-xs text-[#7A6352]">
                      {lesson.grade || 'Giáo lý thiếu nhi'} ·{' '}
                      {new Date(lesson.updatedAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="pastelBlue"
                      size="sm"
                      onClick={() => onGenerateQuestionsFromLesson(lesson)}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Tạo câu hỏi AI
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenSlides([lesson])}
                    >
                      Slide
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick AI PowerPoint Access */}
        <section
          aria-labelledby="quick-ppt-heading"
          className="lg:col-span-4 rounded-2xl border border-[#DFC9A8] bg-[#F5E9D5]/80 p-5 flex flex-col justify-between gap-4 shadow-storybook"
        >
          <div className="space-y-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFCF7] border border-[#DFC9A8] text-[#9A7438]">
              <Presentation className="w-5 h-5" />
            </div>
            <h2 id="quick-ppt-heading" className="sb-h2">
              AI tạo PowerPoint
            </h2>
            <p className="text-sm text-[#5B4636] leading-relaxed">
              Soạn bài trình chiếu 16:9 với 4 mẫu sách truyện Công giáo và minh họa sinh động.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="gold"
              size="default"
              className="w-full"
              onClick={() =>
                recentLessons.length > 0
                  ? onOpenSlides([recentLessons[0]])
                  : onOpenSlides([])
              }
            >
              <Presentation className="w-4 h-4" />
              Mở AI tạo PowerPoint
            </Button>
          </div>
        </section>
      </div>

      {/* 4. Recent Quizzes */}
      <section aria-labelledby="quiz-list-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 id="quiz-list-heading" className="sb-h2">
              Bộ câu hỏi gần đây
            </h2>
            <Badge variant="neutral">{quizzes.length}</Badge>
          </div>

          {quizzes.length > 0 && (
            <button
              type="button"
              onClick={onOpenAllQuizzes}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#5B4636] hover:text-[#3D2C1E]"
            >
              <span>Tất cả bộ câu hỏi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-60 rounded-2xl border border-[#E5D5BE] bg-[#FFFCF7] p-4 animate-pulse space-y-3"
              >
                <div className="h-32 rounded-xl bg-[#F5E9D5]" />
                <div className="h-4 w-3/4 rounded bg-[#F5E9D5]" />
                <div className="h-3 w-1/2 rounded bg-[#F5E9D5]" />
              </div>
            ))}
          </div>
        ) : recentQuizzes.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title="Chưa có bộ câu hỏi nào"
            description="Tạo bộ câu hỏi mới hoặc khôi phục 3 bộ câu hỏi mẫu dành cho thiếu nhi."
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
                  Tạo bộ câu hỏi
                </Button>
              </>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentQuizzes.map((quiz) => (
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
