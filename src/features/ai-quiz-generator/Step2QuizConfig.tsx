import React, { useState } from 'react';
import {
  ArrowLeft,
  Sparkles,
  AlertTriangle,
  Loader2,
  BookCheck,
  Sliders,
  Plus,
} from 'lucide-react';
import { AgeGroup, DEFAULT_CATEGORIES } from '@/types/quiz';
import {
  AiQuizConfig,
  ExtractedPageResult,
  InsufficientContentInfo,
} from '@/types/aiQuiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  computeDefaultDistribution,
  validateAiQuizConfig,
  validateDifficultyDistribution,
} from './aiQuizValidation';

interface Step2QuizConfigProps {
  config: AiQuizConfig;
  extractedPages: ExtractedPageResult[];
  categories: string[];
  isGenerating: boolean;
  generateError: string | null;
  insufficientContentInfo: InsufficientContentInfo | null;
  onChangeConfig: (next: AiQuizConfig) => void;
  onAddCustomCategory: (name: string) => Promise<string>;
  onBackToStep1: () => void;
  onGenerateQuiz: () => void;
}

const AGE_GROUPS: AgeGroup[] = [
  '7–8 tuổi (Khai tâm)',
  '8–9 tuổi (Rước lễ)',
  '9–10 tuổi (Thêm sức)',
  '7–10 tuổi (Chung)',
];

export const Step2QuizConfig: React.FC<Step2QuizConfigProps> = ({
  config,
  extractedPages,
  categories,
  isGenerating,
  generateError,
  insufficientContentInfo,
  onChangeConfig,
  onAddCustomCategory,
  onBackToStep1,
  onGenerateQuiz,
}) => {
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showCustomCategory, setShowCustomCategory] = useState(false);

  const distValidation = validateDifficultyDistribution(
    config.totalQuestions,
    config.easyCount,
    config.mediumCount,
    config.hardCount
  );
  const fullValidation = validateAiQuizConfig(config);

  const handleTotalChange = (nextTotalRaw: number) => {
    const safeTotal = Math.max(1, Math.min(30, Math.round(nextTotalRaw) || 1));
    const balanced = computeDefaultDistribution(safeTotal);
    onChangeConfig({
      ...config,
      totalQuestions: safeTotal,
      ...balanced,
    });
  };

  const handleTogglePage = (pageNumber: number) => {
    const exists = config.selectedPages.includes(pageNumber);
    const nextPages = exists
      ? config.selectedPages.filter((n) => n !== pageNumber)
      : [...config.selectedPages, pageNumber].sort((a, b) => a - b);
    onChangeConfig({
      ...config,
      selectedPages: nextPages,
    });
  };

  const handleCreateCustomCategory = async () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    const saved = await onAddCustomCategory(trimmed);
    onChangeConfig({ ...config, category: saved });
    setNewCategoryInput('');
    setShowCustomCategory(false);
  };

  const availableCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...categories])
  );

  return (
    <div className="space-y-6">
      {/* Quiz Identity Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookCheck className="w-5 h-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            Thông tin bộ câu hỏi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="ai-quiz-title"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Tên bộ câu hỏi *
            </label>
            <input
              id="ai-quiz-title"
              data-testid="ai-config-title"
              type="text"
              value={config.quizTitle}
              onChange={(e) =>
                onChangeConfig({ ...config, quizTitle: e.target.value })
              }
              placeholder="Ví dụ: Bài 5 – Chúa Giêsu yêu thương thiếu nhi"
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="ai-quiz-age"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Độ tuổi thiếu nhi
            </label>
            <select
              id="ai-quiz-age"
              value={config.recommendedAge}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  recommendedAge: e.target.value as AgeGroup,
                })
              }
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="ai-quiz-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Chủ đề giáo lý
              </label>
              <button
                type="button"
                onClick={() => setShowCustomCategory((v) => !v)}
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Thêm chủ đề mới
              </button>
            </div>
            <select
              id="ai-quiz-category"
              value={config.category}
              onChange={(e) =>
                onChangeConfig({ ...config, category: e.target.value })
              }
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {showCustomCategory && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="Nhập tên chủ đề mới..."
                  className="flex-1 h-9 rounded-lg border border-slate-200 px-3 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCreateCustomCategory}
                >
                  Thêm
                </Button>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="ai-focus-topic"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Chủ đề trọng tâm (tùy chọn)
            </label>
            <input
              id="ai-focus-topic"
              type="text"
              value={config.focusTopic}
              onChange={(e) =>
                onChangeConfig({ ...config, focusTopic: e.target.value })
              }
              placeholder="Ví dụ: Ý nghĩa Bí tích Rửa Tội, điều răn yêu thương..."
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      {/* Question Count & Difficulty Distribution */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Số lượng câu hỏi & phân bổ độ khó
            </h2>
          </div>
          <Badge variant={distValidation.valid ? 'success' : 'danger'}>
            {config.easyCount} Dễ + {config.mediumCount} Trung bình +{' '}
            {config.hardCount} Khó ={' '}
            {config.easyCount + config.mediumCount + config.hardCount}/
            {config.totalQuestions} câu
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label
              htmlFor="ai-total-questions"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Tổng số câu (1–30)
            </label>
            <input
              id="ai-total-questions"
              data-testid="ai-config-total"
              type="number"
              min={1}
              max={30}
              value={config.totalQuestions}
              onChange={(e) => handleTotalChange(Number(e.target.value))}
              className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-900"
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">
              Chọn nhanh:
            </span>
            {[5, 10, 15, 20].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleTotalChange(num)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  config.totalQuestions === num
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {num} câu
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onChangeConfig({
                  ...config,
                  ...computeDefaultDistribution(config.totalQuestions),
                })
              }
              className="text-xs font-semibold text-blue-600 hover:underline ml-auto"
            >
              Cân bằng tỷ lệ 5 / 3 / 2
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-easy-count"
                className="text-xs font-bold text-emerald-900"
              >
                Số câu Dễ
              </label>
              <span className="text-[11px] font-semibold text-emerald-700">
                Nhận biết • Trực tiếp
              </span>
            </div>
            <input
              id="ai-easy-count"
              data-testid="ai-config-easy"
              type="number"
              min={0}
              max={30}
              value={config.easyCount}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  easyCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-9 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-bold text-slate-900"
            />
            <p className="text-[11px] text-emerald-800">
              Ghi nhớ một ý rõ ràng trong bài, từ ngữ đơn giản.
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-medium-count"
                className="text-xs font-bold text-amber-900"
              >
                Số câu Trung bình
              </label>
              <span className="text-[11px] font-semibold text-amber-700">
                Thông hiểu • Liên hệ
              </span>
            </div>
            <input
              id="ai-medium-count"
              data-testid="ai-config-medium"
              type="number"
              min={0}
              max={30}
              value={config.mediumCount}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  mediumCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-9 rounded-lg border border-amber-200 bg-white px-3 text-sm font-bold text-slate-900"
            />
            <p className="text-[11px] text-amber-800">
              Hiểu ý nghĩa, so sánh nhẹ nhàng hoặc nối 2 ý trong bài.
            </p>
          </div>

          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-hard-count"
                className="text-xs font-bold text-violet-900"
              >
                Số câu Khó
              </label>
              <span className="text-[11px] font-semibold text-violet-700">
                Vận dụng • Tình huống
              </span>
            </div>
            <input
              id="ai-hard-count"
              data-testid="ai-config-hard"
              type="number"
              min={0}
              max={30}
              value={config.hardCount}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  hardCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-9 rounded-lg border border-violet-200 bg-white px-3 text-sm font-bold text-slate-900"
            />
            <p className="text-[11px] text-violet-800">
              Vận dụng bài học vào tình huống thực tế của trẻ 7–10 tuổi.
            </p>
          </div>
        </div>

        {!distValidation.valid && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {distValidation.error}
          </p>
        )}

        {/* Scope & Ordering Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phạm vi trang sách
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, pageSelectionMode: 'all' })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.pageSelectionMode === 'all'
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Tất cả ({extractedPages.length} trang)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    pageSelectionMode: 'range',
                    selectedPages:
                      config.selectedPages.length > 0
                        ? config.selectedPages
                        : extractedPages.map((p) => p.pageNumber),
                  })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.pageSelectionMode === 'range'
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Chọn trang
              </button>
            </div>
            {config.pageSelectionMode === 'range' && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {extractedPages.map((ep) => {
                  const selected = config.selectedPages.includes(ep.pageNumber);
                  return (
                    <button
                      key={ep.pageNumber}
                      type="button"
                      onClick={() => handleTogglePage(ep.pageNumber)}
                      className={`rounded-md px-2 py-1 text-xs font-semibold border ${
                        selected
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Trang {ep.pageNumber}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mức độ bám sát sách
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, strictness: 'strict_book' })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.strictness === 'strict_book'
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Bám sát sách
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    strictness: 'expanded_catechism',
                  })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.strictness === 'expanded_catechism'
                    ? 'bg-amber-50 border-amber-500 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Mở rộng giáo lý
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thứ tự độ khó
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    difficultyOrder: 'easy_to_hard',
                  })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.difficultyOrder === 'easy_to_hard'
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Dễ → Khó
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({ ...config, difficultyOrder: 'mixed' })
                }
                className={`flex-1 rounded-lg py-1.5 px-2.5 text-xs font-semibold border ${
                  config.difficultyOrder === 'mixed'
                    ? 'bg-blue-50 border-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                Xen kẽ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Insufficient Content Suggestion Banner */}
      {insufficientContentInfo && !insufficientContentInfo.sufficient && (
        <div
          role="status"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-amber-950">
              <p className="font-bold">
                Nội dung sách chưa đủ ý để tạo trọn bộ mà không trùng lặp
              </p>
              <p>{insufficientContentInfo.reason}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pl-7">
            {insufficientContentInfo.suggestedMaxQuestions >= 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  handleTotalChange(
                    insufficientContentInfo.suggestedMaxQuestions
                  )
                }
              >
                Giảm xuống {insufficientContentInfo.suggestedMaxQuestions} câu
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBackToStep1}
            >
              Quay lại Bước 1 bổ sung trang sách
            </Button>
          </div>
        </div>
      )}

      {generateError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs sm:text-sm font-medium text-rose-800"
        >
          {generateError}
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={isGenerating}
          onClick={onBackToStep1}
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại kiểm tra tài liệu
        </Button>

        <Button
          type="button"
          variant="default"
          size="lg"
          data-testid="ai-generate-btn"
          disabled={!fullValidation.valid || isGenerating}
          onClick={onGenerateQuiz}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Groq AI đang soạn câu hỏi...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Tạo câu hỏi bằng AI
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
