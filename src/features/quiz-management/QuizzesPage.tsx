import React from 'react';
import {
  BookOpen,
  FileSpreadsheet,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Quiz } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PopoverMenu } from '@/components/ui/popover-menu';
import { QuizCard } from '@/features/quiz-management/QuizCard';

interface QuizzesPageProps {
  quizzes: Quiz[];
  categories: string[];
  isLoading: boolean;
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onCreateNew: () => void;
  onOpenAiWizard: () => void;
  onOpenImportModal: () => void;
  onRestoreSamples: () => void;
  onPlayQuiz: (quiz: Quiz) => void;
  onChooseGameMode: (quiz: Quiz) => void;
  onEditQuiz: (quiz: Quiz) => void;
  onDuplicateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quiz: Quiz) => void;
  onExportExcel: (quiz: Quiz) => void;
  onExportJson: (quiz: Quiz) => void;
}

export const QuizzesPage: React.FC<QuizzesPageProps> = ({
  quizzes,
  categories,
  isLoading,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onCategoryChange,
  onCreateNew,
  onOpenAiWizard,
  onOpenImportModal,
  onRestoreSamples,
  onPlayQuiz,
  onChooseGameMode,
  onEditQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onExportExcel,
  onExportJson,
}) => {
  const filteredQuizzes = quizzes.filter((q) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      q.title.toLowerCase().includes(query) ||
      q.description.toLowerCase().includes(query) ||
      q.category.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === 'Tất cả' || q.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5D5BE] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="sb-h1">Bộ câu hỏi giáo lý</h1>
            <Badge variant="neutral">{filteredQuizzes.length} bộ</Badge>
          </div>
          <p className="mt-1 text-sm text-[#7A6352]">
            Quản lý, tìm kiếm, chỉnh sửa và mở đố vui ABCD cho thiếu nhi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PopoverMenu
            align="right"
            menuClassName="w-56 p-2"
            trigger={
              <Button type="button" variant="outline" size="sm">
                <MoreHorizontal className="w-4 h-4" />
                Tiện ích thêm
              </Button>
            }
          >
            {(close) => (
              <div className="space-y-1 text-xs font-semibold text-[#4A382B]">
                <button
                  type="button"
                  data-testid="open-import-modal-btn"
                  onClick={() => {
                    close();
                    onOpenImportModal();
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B6E45]" />
                  Nhập Excel / JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onRestoreSamples();
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#9A7438]" />
                  Khôi phục 3 bộ mẫu
                </button>
              </div>
            )}
          </PopoverMenu>

          <Button
            type="button"
            variant="pastelBlue"
            size="sm"
            data-testid="quizzes-open-ai-wizard-btn"
            onClick={onOpenAiWizard}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Tạo câu hỏi bằng AI
          </Button>
          <Button
            type="button"
            variant="default"
            size="default"
            onClick={onCreateNew}
          >
            <Plus className="w-4 h-4 text-[#F5DE9B]" />
            Tạo bộ câu hỏi mới
          </Button>
        </div>
      </div>

      {/* Single-Row Clean Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9A8573] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm kiếm bộ câu hỏi theo tên hoặc chủ đề..."
            aria-label="Tìm kiếm bộ câu hỏi"
            className="sb-input h-10 pl-10"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          aria-label="Lọc theo chủ đề"
          className="sb-input h-10 sm:w-64 font-medium"
        >
          <option value="Tất cả">Tất cả chủ đề ({quizzes.length})</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Grid or Empty */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-60 rounded-2xl border border-[#E5D5BE] bg-[#FFFCF7] p-4 animate-pulse"
            />
          ))}
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-6 h-6" />}
          title="Không tìm thấy bộ câu hỏi phù hợp"
          description="Thử xóa bộ lọc tìm kiếm, tạo bộ câu hỏi mới hoặc nhập từ Excel / JSON."
          action={
            <>
              {(searchQuery || selectedCategory !== 'Tất cả') && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onSearchChange('');
                    onCategoryChange('Tất cả');
                  }}
                >
                  Xóa bộ lọc
                </Button>
              )}
              <Button type="button" variant="default" onClick={onCreateNew}>
                <Plus className="w-4 h-4" />
                Tạo bộ câu hỏi mới
              </Button>
            </>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredQuizzes.map((quiz) => (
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
    </div>
  );
};
