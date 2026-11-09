import React, { useRef, useState } from 'react';
import {
  PlusCircle,
  BookOpen,
  Play,
  HelpCircle,
  Search,
  Sparkles,
  RotateCcw,
  Palette,
  Filter,
  History,
} from 'lucide-react';
import { Quiz, AppThemeId, SavedGameSession } from '@/types/quiz';
import { Button } from '@/components/ui/button';
import { LittleAngelMascot } from '@/components/FaithDecorations';
import { QuizCard } from '@/features/quiz-management/QuizCard';
import { APP_THEMES } from '@/utils/themes';

interface DashboardPageProps {
  quizzes: Quiz[];
  categories: string[];
  isLoading: boolean;
  searchQuery: string;
  selectedCategory: string;
  currentTheme: AppThemeId;
  savedSession: SavedGameSession | null;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onThemeChange: (theme: AppThemeId) => void;
  onCreateNew: () => void;
  onPlayQuiz: (quiz: Quiz) => void;
  onEditQuiz: (quiz: Quiz) => void;
  onDuplicateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quiz: Quiz) => void;
  onOpenGuide: () => void;
  onRestoreSamples: () => void;
  onResumeSavedSession: () => void;
  onDiscardSavedSession: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  quizzes,
  categories,
  isLoading,
  searchQuery,
  selectedCategory,
  currentTheme,
  savedSession,
  onSearchChange,
  onCategoryChange,
  onThemeChange,
  onCreateNew,
  onPlayQuiz,
  onEditQuiz,
  onDuplicateQuiz,
  onDeleteQuiz,
  onOpenGuide,
  onRestoreSamples,
  onResumeSavedSession,
  onDiscardSavedSession,
}) => {
  const quizListRef = useRef<HTMLDivElement | null>(null);
  const [showThemePicker, setShowThemePicker] = useState(false);

  const filteredQuizzes = quizzes.filter((q) => {
    const matchesSearch =
      !searchQuery.trim() ||
      q.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      q.description.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      q.category.toLowerCase().includes(searchQuery.trim().toLowerCase());

    const matchesCategory =
      selectedCategory === 'Tất cả' || q.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleQuickPlayFirst = () => {
    if (filteredQuizzes.length > 0) {
      onPlayQuiz(filteredQuizzes[0]);
    } else if (quizzes.length > 0) {
      onPlayQuiz(quizzes[0]);
    } else {
      onCreateNew();
    }
  };

  const scrollToMyQuizzes = () => {
    quizListRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-5">
      {/* Top Navbar with Logo, Theme Selector & Guide */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-3 border-[#BDE7FF] bg-white/90 backdrop-blur-md px-5 py-3 shadow-cute mb-6">
        <div className="flex items-center gap-3">
          <LittleAngelMascot className="w-12 h-12" mood="happy" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-800">
                Bé Vui Học Giáo Lý
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#FFF1B8] px-2.5 py-0.5 text-xs font-extrabold text-amber-900 border border-amber-300">
                <Sparkles className="w-3 h-3 text-amber-600" />
                Little Faith Quiz
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-sky-700">
              Cùng học giáo lý – Cùng lớn lên trong tình yêu Chúa!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Theme switcher button */}
          <div className="relative">
            <Button
              type="button"
              variant="pastelYellow"
              size="sm"
              onClick={() => setShowThemePicker((prev) => !prev)}
            >
              <Palette className="w-4 h-4" />
              <span>Chủ đề: {APP_THEMES[currentTheme].name}</span>
            </Button>

            {showThemePicker && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl border-2 border-amber-200 bg-white p-3 shadow-xl z-30">
                <p className="text-xs font-extrabold text-slate-500 uppercase px-2 mb-2">
                  Chọn giao diện yêu thích
                </p>
                <div className="space-y-1.5">
                  {Object.values(APP_THEMES).map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        onThemeChange(theme.id);
                        setShowThemePicker(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                        currentTheme === theme.id
                          ? 'bg-[#BDE7FF]/50 border border-sky-300 font-black text-sky-950'
                          : 'hover:bg-slate-50 text-slate-700 font-bold'
                      }`}
                    >
                      <span className="text-xl">{theme.icon}</span>
                      <div>
                        <div className="text-sm">{theme.name}</div>
                        <div className="text-[11px] font-normal text-slate-500 line-clamp-1">
                          {theme.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onCreateNew}
          >
            <PlusCircle className="w-4 h-4" />
            Tạo bộ câu hỏi trên web
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenGuide}
          >
            <HelpCircle className="w-4 h-4 text-sky-600" />
            Hướng dẫn
          </Button>
        </div>
      </header>

      {/* Saved Game Session Recovery Banner */}
      {savedSession && (
        <div className="mb-6 rounded-3xl border-3 border-amber-300 bg-gradient-to-r from-[#FFF1B8] via-[#FFFDF7] to-[#FFD6E7]/50 p-4 shadow-cute flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-slate-900 shadow-sm">
              <History className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950 mb-0.5">
                KHÔI PHỤC PHIÊN CHƠI ĐANG DỞ
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-800">
                Đang chơi bộ: "{savedSession.quizTitle}" (Câu {savedSession.currentIndex + 1} /{' '}
                {savedSession.playableQuestions.length})
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Giáo lý viên muốn tiếp tục ngay tại câu đang dừng hay bắt đầu phiên mới?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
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
              size="default"
              onClick={onResumeSavedSession}
            >
              <Play className="w-4 h-4 fill-current" />
              Tiếp tục chơi ngay
            </Button>
          </div>
        </div>
      )}

      {/* Hero Section with 4 Main Functional Buttons (Laptop-proportioned) */}
      <section className="relative overflow-hidden rounded-3xl border-3 border-[#BDE7FF] bg-gradient-to-br from-[#BDE7FF]/45 via-[#FFFDF7] to-[#FFD6E7]/45 p-5 sm:p-7 shadow-cute mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-sky-200 px-3.5 py-1 text-xs font-extrabold text-sky-800 shadow-sm">
              <span>🌈</span>
              <span>Hành trình khám phá đức tin dành cho thiếu nhi 7–10 tuổi</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-800 leading-tight">
              Cùng học giáo lý –{' '}
              <span className="text-sky-600 underline decoration-wavy decoration-amber-400 underline-offset-4">
                Cùng lớn lên
              </span>{' '}
              trong tình yêu Chúa!
            </h2>

            <p className="text-sm sm:text-base text-slate-600 font-medium max-w-2xl leading-relaxed">
              Soạn câu hỏi trực tiếp ngay trên trang web và trình chiếu toàn màn hình cho lớp giáo lý. Các em thiếu nhi xung phong giơ tay trả lời miệng thật vui tươi và sinh động!
            </p>

            {/* The 4 required Main Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-1">
              <Button
                type="button"
                variant="default"
                size="default"
                onClick={onCreateNew}
                className="w-full justify-center"
              >
                <PlusCircle className="w-4 h-4" />
                Tạo bộ câu hỏi mới
              </Button>

              <Button
                type="button"
                variant="pastelYellow"
                size="default"
                onClick={scrollToMyQuizzes}
                className="w-full justify-center"
              >
                <BookOpen className="w-4 h-4" />
                Bộ câu hỏi của tôi
              </Button>

              <Button
                type="button"
                variant="emerald"
                size="default"
                onClick={handleQuickPlayFirst}
                className="w-full justify-center"
              >
                <Play className="w-4 h-4 fill-current" />
                Chơi ngay
              </Button>

              <Button
                type="button"
                variant="pastelPink"
                size="default"
                onClick={onOpenGuide}
                className="w-full justify-center"
              >
                <HelpCircle className="w-4 h-4" />
                Hướng dẫn sử dụng
              </Button>
            </div>
          </div>

          {/* Cute Hero Mascot Card */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="relative rounded-3xl bg-white/90 border-2 border-pink-200 p-4 shadow-cute text-center max-w-xs w-full">
              <div className="mx-auto mb-2 flex items-center justify-center">
                <LittleAngelMascot className="w-20 h-20 animate-float" mood="cheering" />
              </div>
              <div className="rounded-2xl bg-[#FFF1B8]/70 px-3.5 py-2 border border-amber-200">
                <p className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider">
                  Trình chiếu vừa khít màn hình Laptop
                </p>
                <p className="text-xs sm:text-sm font-black text-slate-800 mt-0.5">
                  Chỉ Giáo lý viên mới có quyền công bố đáp án đúng! ✨
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* My Quizzes Section with Search & Topic Filter */}
      <section ref={quizListRef} className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
              <span>📚</span>
              <span>Bộ câu hỏi của tôi</span>
              <span className="rounded-full bg-[#BDE7FF] px-3 py-0.5 text-xs font-extrabold text-sky-900">
                {filteredQuizzes.length} bộ
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
              Chọn bộ câu hỏi để trình chiếu hoặc bấm "Thêm bộ câu hỏi" để tự soạn trực tiếp trên web
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRestoreSamples}
              title="Khôi phục 3 bộ câu hỏi mẫu mặc định"
            >
              <RotateCcw className="w-4 h-4 text-sky-600" />
              Khôi phục bộ mẫu
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onCreateNew}
            >
              <PlusCircle className="w-4 h-4" />
              Thêm bộ câu hỏi
            </Button>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm kiếm bộ câu hỏi theo tên, mô tả hoặc chủ đề..."
                aria-label="Tìm kiếm bộ câu hỏi"
                className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-500 hidden sm:block" />
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                aria-label="Lọc theo chủ đề"
                className="rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 focus:border-sky-400 focus:outline-none"
              >
                <option value="Tất cả">Tất cả chủ đề ({quizzes.length})</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {['Tất cả', ...categories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold transition-all ${
                    active
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-[#BDE7FF]/50 hover:text-sky-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading, Empty, or Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-3xl border-2 border-slate-200 bg-white/70 p-4 animate-pulse flex flex-col justify-between"
              >
                <div className="h-36 rounded-2xl bg-slate-200" />
                <div className="space-y-2.5">
                  <div className="h-5 w-3/4 rounded bg-slate-200" />
                  <div className="h-4 w-full rounded bg-slate-200" />
                  <div className="h-10 w-full rounded-2xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="rounded-3xl border-3 border-dashed border-sky-300 bg-white/80 p-10 text-center">
            <LittleAngelMascot className="w-16 h-16 mx-auto mb-3" mood="thinking" />
            <h3 className="text-lg font-black text-slate-800 mb-1.5">
              Chưa tìm thấy bộ câu hỏi nào phù hợp
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto mb-5">
              Giáo lý viên có thể tạo bộ câu hỏi mới trực tiếp trên web, xóa bộ lọc tìm kiếm hoặc khôi phục 3 bộ câu hỏi giáo lý mẫu.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {searchQuery || selectedCategory !== 'Tất cả' ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onSearchChange('');
                    onCategoryChange('Tất cả');
                  }}
                >
                  Xóa bộ lọc tìm kiếm
                </Button>
              ) : null}
              <Button type="button" variant="pastelYellow" onClick={onRestoreSamples}>
                <RotateCcw className="w-4 h-4" />
                Khôi phục 3 bộ câu hỏi mẫu
              </Button>
              <Button type="button" variant="default" onClick={onCreateNew}>
                <PlusCircle className="w-4 h-4" />
                Tạo bộ câu hỏi mới
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                onPlay={onPlayQuiz}
                onEdit={onEditQuiz}
                onDuplicate={onDuplicateQuiz}
                onDeleteRequest={onDeleteQuiz}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
