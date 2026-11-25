import React, { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  ArrowLeft,
  Save,
  Plus,
  Eye,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Play,
  FolderPlus,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AgeGroup,
  DifficultyLevel,
  OptionKey,
  QuizWithQuestions,
  DEFAULT_CATEGORIES,
} from '@/types/quiz';
import {
  QuestionFormValues,
  QuizMetadataFormValues,
  quizMetadataSchema,
  validateQuestionInput,
} from '@/utils/validation';
import { PRESET_COVERS, CUTE_ILLUSTRATIONS } from '@/assets/illustrations';
import { Button } from '@/components/ui/button';
import { PopoverMenu } from '@/components/ui/popover-menu';
import {
  EditableQuestionItem,
  SortableQuestionItem,
} from './SortableQuestionItem';
import { QuestionPreviewModal } from './QuestionPreviewModal';
import { DeleteConfirmModal } from '@/features/quiz-management/DeleteConfirmModal';

interface QuizEditorPageProps {
  initialQuiz: QuizWithQuestions | null;
  categories: string[];
  onSaveQuiz: (
    quizId: string | null,
    metadata: QuizMetadataFormValues,
    questions: (QuestionFormValues & { id?: string })[]
  ) => Promise<QuizWithQuestions>;
  onSaveAndPlay: (
    quizId: string | null,
    metadata: QuizMetadataFormValues,
    questions: (QuestionFormValues & { id?: string })[]
  ) => Promise<void>;
  onAddCustomCategory: (name: string) => Promise<string>;
  onBack: () => void;
}

function createEmptyQuestion(): EditableQuestionItem {
  return {
    localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    content: '',
    imageUrl: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
    explanation: '',
    bibleVerse: '',
    difficulty: 'Dễ',
    points: 10,
  };
}

const DRAFT_STORAGE_KEY = 'little_faith_editor_draft_v1';

const OPTION_BADGES: Record<OptionKey, string> = {
  A: 'bg-blue-600 text-white',
  B: 'bg-rose-600 text-white',
  C: 'bg-amber-500 text-white',
  D: 'bg-violet-600 text-white',
};

export const QuizEditorPage: React.FC<QuizEditorPageProps> = ({
  initialQuiz,
  categories,
  onSaveQuiz,
  onSaveAndPlay,
  onAddCustomCategory,
  onBack,
}) => {
  // Quiz Metadata state
  const [title, setTitle] = useState(initialQuiz?.title ?? '');
  const [description, setDescription] = useState(initialQuiz?.description ?? '');
  const [category, setCategory] = useState(
    initialQuiz?.category ?? DEFAULT_CATEGORIES[1]
  );
  const [coverImage, setCoverImage] = useState(
    initialQuiz?.coverImage ?? CUTE_ILLUSTRATIONS.jesusGoodShepherd
  );
  const [recommendedAge, setRecommendedAge] = useState<AgeGroup>(
    initialQuiz?.recommendedAge ?? '7–10 tuổi (Chung)'
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialQuiz?.difficulty ?? 'Dễ'
  );

  // Expandable sections (keep core editor ultra-clean)
  const [showMetaDetails, setShowMetaDetails] = useState(false);
  const [showAdvancedQuestion, setShowAdvancedQuestion] = useState(false);
  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Questions state
  const [questions, setQuestions] = useState<EditableQuestionItem[]>(() => {
    if (initialQuiz && initialQuiz.questions.length > 0) {
      return initialQuiz.questions.map((q) => ({
        localId: `local-${q.id}`,
        id: q.id,
        content: q.content,
        imageUrl: q.imageUrl || '',
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        bibleVerse: q.bibleVerse || '',
        difficulty: q.difficulty || 'Dễ',
        points: q.points ?? 10,
      }));
    }
    return [createEmptyQuestion()];
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(null);

  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Auto-save draft to localStorage whenever form changes
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            quizId: initialQuiz?.id ?? null,
            title,
            description,
            category,
            coverImage,
            recommendedAge,
            difficulty,
            questions,
            updatedAt: new Date().toISOString(),
          })
        );
        setSaveMessage('Đã lưu nháp');
      } catch {
        // Ignore quota errors
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [
    initialQuiz?.id,
    title,
    description,
    category,
    coverImage,
    recommendedAge,
    difficulty,
    questions,
  ]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeQuestion = questions[activeIndex] ?? questions[0];
  const activeValidation = activeQuestion
    ? validateQuestionInput(activeQuestion)
    : { valid: false, errors: {} };

  const selectedCoverLabel =
    PRESET_COVERS.find((p) => p.url === coverImage)?.label ||
    'Ảnh tải lên';

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setQuestions((items) => {
      const oldIndex = items.findIndex((i) => i.localId === active.id);
      const newIndex = items.findIndex((i) => i.localId === over.id);
      if (oldIndex < 0 || newIndex < 0) return items;
      setActiveIndex(newIndex);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const updateQuestionAt = (
    index: number,
    partial: Partial<EditableQuestionItem>
  ) => {
    setErrorMessage(null);
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...partial } : q))
    );
  };

  const updateActiveQuestion = (partial: Partial<EditableQuestionItem>) => {
    updateQuestionAt(activeIndex, partial);
  };

  const handleAddQuestion = () => {
    const newQ = createEmptyQuestion();
    setQuestions((prev) => [...prev, newQ]);
    setActiveIndex(questions.length);
  };

  const handleDuplicateQuestion = (index: number) => {
    const src = questions[index];
    if (!src) return;
    const copy: EditableQuestionItem = {
      ...src,
      id: undefined,
      localId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      content: `${src.content} (Bản sao)`,
    };
    const next = [...questions];
    next.splice(index + 1, 0, copy);
    setQuestions(next);
    setActiveIndex(index + 1);
  };

  const handleConfirmDeleteQuestion = () => {
    if (deleteTargetIndex === null) return;
    if (questions.length <= 1) {
      setErrorMessage('Bộ câu hỏi cần có ít nhất 1 câu hỏi.');
      setDeleteTargetIndex(null);
      return;
    }
    const next = questions.filter((_, idx) => idx !== deleteTargetIndex);
    setQuestions(next);
    setActiveIndex(Math.max(0, Math.min(activeIndex, next.length - 1)));
    setDeleteTargetIndex(null);
  };

  const handleCreateCustomCategory = async () => {
    if (!newCategoryName.trim()) return;
    const added = await onAddCustomCategory(newCategoryName.trim());
    setCategory(added);
    setNewCategoryName('');
    setShowCustomCategoryInput(false);
  };

  const validateAllBeforeSave = (): {
    valid: boolean;
    metadata?: QuizMetadataFormValues;
  } => {
    setErrorMessage(null);

    const metaParse = quizMetadataSchema.safeParse({
      title,
      description,
      category,
      coverImage,
      recommendedAge,
      difficulty,
    });

    if (!metaParse.success) {
      setErrorMessage(
        metaParse.error.issues[0]?.message || 'Thông tin bộ câu hỏi chưa hợp lệ'
      );
      return { valid: false };
    }

    if (questions.length === 0) {
      setErrorMessage('Vui lòng thêm ít nhất 1 câu hỏi vào bộ câu hỏi.');
      return { valid: false };
    }

    for (let i = 0; i < questions.length; i++) {
      const qCheck = validateQuestionInput(questions[i]);
      if (!qCheck.valid) {
        setActiveIndex(i);
        const firstErr = Object.values(qCheck.errors)[0];
        setErrorMessage(`Câu hỏi số ${i + 1} chưa hợp lệ: ${firstErr}`);
        return { valid: false };
      }
    }

    return { valid: true, metadata: metaParse.data };
  };

  const handleSave = async () => {
    const check = validateAllBeforeSave();
    if (!check.valid || !check.metadata) return;

    setIsSaving(true);
    try {
      await onSaveQuiz(initialQuiz?.id ?? null, check.metadata, questions);
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setSaveMessage('Đã lưu thành công');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Không thể lưu bộ câu hỏi'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndPlayNow = async () => {
    const check = validateAllBeforeSave();
    if (!check.valid || !check.metadata) return;

    setIsSaving(true);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      await onSaveAndPlay(initialQuiz?.id ?? null, check.metadata, questions);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Không thể lưu và bắt đầu trò chơi'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'cover' | 'question',
    questionIdx = activeIndex
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'cover') {
          setCoverImage(reader.result);
        } else {
          updateQuestionAt(questionIdx, { imageUrl: reader.result });
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const validCount = questions.filter((q) => validateQuestionInput(q).valid).length;
  const hasAdvancedValues = Boolean(
    activeQuestion?.imageUrl ||
      activeQuestion?.bibleVerse ||
      (activeQuestion?.difficulty && activeQuestion.difficulty !== 'Dễ') ||
      (activeQuestion?.points && activeQuestion.points !== 10)
  );

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-slate-900">
      {/* Sticky Minimal Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-6xl h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Quay lại</span>
            </Button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {initialQuiz ? 'Chỉnh sửa bộ câu hỏi' : 'Tạo bộ câu hỏi mới'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>
                  {validCount}/{questions.length} câu hợp lệ
                </span>
                {saveMessage && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      {saveMessage}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PopoverMenu
              align="right"
              trigger={
                <Button type="button" variant="outline" size="icon" title="Thêm thao tác">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              }
            >
              {(close) => (
                <div className="text-xs font-medium text-slate-700 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      setPreviewIndex(activeIndex);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-slate-100 text-left"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    Xem trước Câu {activeIndex + 1}
                  </button>
                </div>
              )}
            </PopoverMenu>

            <Button
              type="button"
              variant="outline"
              size="default"
              disabled={isSaving}
              onClick={handleSave}
            >
              <Save className="w-4 h-4" />
              Lưu bộ câu hỏi
            </Button>

            <Button
              type="button"
              variant="emerald"
              size="default"
              disabled={isSaving}
              onClick={handleSaveAndPlayNow}
            >
              <Play className="w-4 h-4 fill-current" />
              Lưu & Chơi ngay
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-5">
        {/* Error Alert Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Compact Quiz Info Bar + Expandable Cover / Details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="quiz-title-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tên bộ câu hỏi <span className="text-rose-500">*</span>
              </label>
              <input
                id="quiz-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Đố vui Giáo lý Khai Tâm"
                className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-4">
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="quiz-category-select"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Chủ đề <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowCustomCategoryInput((v) => !v)}
                  className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  <FolderPlus className="w-3 h-3" />
                  Tạo chủ đề mới
                </button>
              </div>

              {showCustomCategoryInput ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Tên chủ đề mới..."
                    className="flex-1 h-10 rounded-xl border border-blue-300 px-3 text-sm font-medium focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={handleCreateCustomCategory}
                  >
                    Thêm
                  </Button>
                </div>
              ) : (
                <select
                  id="quiz-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  {Array.from(
                    new Set([...DEFAULT_CATEGORIES, ...categories, category])
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="md:col-span-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd}
                  alt={`Demo ảnh đại diện: ${selectedCoverLabel}`}
                  data-testid="cover-image-preview"
                  className="h-10 w-14 shrink-0 rounded-lg object-cover border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setShowMetaDetails((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Ảnh bìa & Chi tiết</span>
                  {showMetaDetails ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {showMetaDetails && (
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="quiz-desc-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Mô tả ngắn
                  </label>
                  <input
                    id="quiz-desc-input"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Giới thiệu ngắn gọn nội dung bộ câu hỏi..."
                    className="w-full h-9 rounded-lg border border-slate-200 px-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Độ tuổi đề xuất
                  </label>
                  <select
                    value={recommendedAge}
                    onChange={(e) =>
                      setRecommendedAge(e.target.value as AgeGroup)
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800"
                  >
                    <option value="7–10 tuổi (Chung)">7–10 tuổi (Chung)</option>
                    <option value="7–8 tuổi (Khai tâm)">7–8 tuổi (Khai tâm)</option>
                    <option value="8–9 tuổi (Rước lễ)">8–9 tuổi (Rước lễ)</option>
                    <option value="9–10 tuổi (Thêm sức)">9–10 tuổi (Thêm sức)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Độ khó chung
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as DifficultyLevel)
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800"
                  >
                    <option value="Dễ">Dễ</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Khó">Khó</option>
                  </select>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Chọn ảnh đại diện ({selectedCoverLabel})
                  </span>
                  <label className="cursor-pointer text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Tải ảnh riêng
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFileUpload(e, 'cover')}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {PRESET_COVERS.map((preset) => {
                    const isSelected = coverImage === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCoverImage(preset.url)}
                        className={`rounded-lg border p-1 text-center transition-colors ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-9 w-full rounded object-cover"
                        />
                        <span className="mt-1 block text-[10px] font-medium text-slate-700 truncate">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Clean 2-Column Workspace: Left Question List + Right Focused Question Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Question List */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Danh sách câu hỏi ({questions.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Kéo thả để sắp xếp lại thứ tự
                </p>
              </div>
            </div>

            <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={questions.map((q) => q.localId)}
                  strategy={verticalListSortingStrategy}
                >
                  {questions.map((item, idx) => (
                    <SortableQuestionItem
                      key={item.localId}
                      item={item}
                      index={idx}
                      isActive={idx === activeIndex}
                      onSelect={() => setActiveIndex(idx)}
                      onDuplicate={() => handleDuplicateQuestion(idx)}
                      onDelete={() => setDeleteTargetIndex(idx)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleAddQuestion}
            >
              <Plus className="w-4 h-4" />
              Thêm câu hỏi mới
            </Button>
          </aside>

          {/* Right Panel: Focused Question Editor */}
          <main className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
            {activeQuestion && (
              <>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                      {activeIndex + 1}
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Câu hỏi số {activeIndex + 1}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Đáp án đúng hiện tại: {activeQuestion.correctAnswer}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewIndex(activeIndex)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem trước
                  </Button>
                </div>

                {/* Question Content */}
                <div>
                  <label
                    htmlFor="question-content-input"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Nội dung câu hỏi <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="question-content-input"
                    rows={3}
                    value={activeQuestion.content}
                    onChange={(e) =>
                      updateActiveQuestion({ content: e.target.value })
                    }
                    placeholder="Nhập câu hỏi giáo lý rõ ràng cho các em thiếu nhi..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-base font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  {activeValidation.errors.content && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {activeValidation.errors.content}
                    </p>
                  )}
                </div>

                {/* 4 Clean Answer Options */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Bốn đáp án & Chọn 1 đáp án đúng{' '}
                    <span className="text-rose-500">*</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        { key: 'A' as OptionKey, field: 'optionA' as const },
                        { key: 'B' as OptionKey, field: 'optionB' as const },
                        { key: 'C' as OptionKey, field: 'optionC' as const },
                        { key: 'D' as OptionKey, field: 'optionD' as const },
                      ] as const
                    ).map((opt) => {
                      const isCorrect =
                        activeQuestion.correctAnswer === opt.key;
                      const value = activeQuestion[opt.field];
                      const errMsg = activeValidation.errors[opt.field];

                      return (
                        <div
                          key={opt.key}
                          className={`rounded-xl border p-3 transition-colors ${
                            isCorrect
                              ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold ${OPTION_BADGES[opt.key]}`}
                            >
                              {opt.key}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateActiveQuestion({ correctAnswer: opt.key })
                              }
                              aria-label={`Chọn ${opt.key} làm đáp án đúng`}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-400 hover:text-emerald-700'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {isCorrect ? 'Đáp án đúng' : 'Chọn đúng'}
                            </button>
                          </div>

                          <input
                            type="text"
                            value={value}
                            onChange={(e) =>
                              updateActiveQuestion({
                                [opt.field]: e.target.value,
                              })
                            }
                            placeholder={`Nhập đáp án ${opt.key}...`}
                            aria-label={`Nội dung đáp án ${opt.key}`}
                            className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                          {errMsg && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {errMsg}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explanation (Optional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Lời giải thích khi công bố đáp án (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={activeQuestion.explanation || ''}
                    onChange={(e) =>
                      updateActiveQuestion({ explanation: e.target.value })
                    }
                    placeholder="Ví dụ: Chúa Giêsu sinh ra tại hang đá Bêlem..."
                    className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Live Question Image Strip if an image is already set (even when collapsed) */}
                {activeQuestion.imageUrl && !showAdvancedQuestion && !hasAdvancedValues && (
                  <img
                    src={activeQuestion.imageUrl}
                    alt="Demo hình minh họa câu hỏi"
                    data-testid="question-image-preview"
                    className="h-16 rounded-lg border border-slate-200 object-contain"
                  />
                )}

                {/* Collapsible Advanced Options (Image, Bible Verse, Difficulty, Points) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedQuestion((v) => !v)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100/70 rounded-xl transition-colors"
                  >
                    <span>
                      Tùy chọn nâng cao (Hình minh họa, Trích dẫn Kinh Thánh, Độ khó)
                    </span>
                    {showAdvancedQuestion || hasAdvancedValues ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>

                  {(showAdvancedQuestion || hasAdvancedValues) && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 space-y-4">
                      {/* Question Illustration with Live Preview */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-700">
                            Hình minh họa câu hỏi
                          </span>
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-semibold text-blue-600 inline-flex items-center gap-1">
                              <ImageIcon className="w-3.5 h-3.5" />
                              Tải ảnh
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleImageFileUpload(e, 'question')
                                }
                                className="hidden"
                              />
                            </label>
                            {activeQuestion.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateActiveQuestion({ imageUrl: '' })
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700"
                              >
                                <X className="w-3.5 h-3.5" />
                                Xóa ảnh
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-center">
                          <div className="w-full sm:w-36 h-20 shrink-0 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
                            {activeQuestion.imageUrl ? (
                              <img
                                src={activeQuestion.imageUrl}
                                alt="Demo hình minh họa câu hỏi"
                                data-testid="question-image-preview"
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                Chưa chọn ảnh
                              </span>
                            )}
                          </div>

                          <div className="flex-1 w-full grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {PRESET_COVERS.map((preset) => {
                              const isSelected =
                                activeQuestion.imageUrl === preset.url;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() =>
                                    updateActiveQuestion({
                                      imageUrl: isSelected ? '' : preset.url,
                                    })
                                  }
                                  className={`rounded-lg border p-1 text-center transition-colors ${
                                    isSelected
                                      ? 'border-blue-600 bg-blue-50'
                                      : 'border-slate-200 bg-white hover:border-slate-300'
                                  }`}
                                >
                                  <img
                                    src={preset.url}
                                    alt={preset.label}
                                    className="h-7 w-full rounded object-cover"
                                  />
                                  <span className="mt-0.5 block text-[10px] font-medium text-slate-600 truncate">
                                    {preset.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Trích dẫn Kinh Thánh / Giáo lý
                          </label>
                          <input
                            type="text"
                            value={activeQuestion.bibleVerse || ''}
                            onChange={(e) =>
                              updateActiveQuestion({
                                bibleVerse: e.target.value,
                              })
                            }
                            placeholder="Ví dụ: Tin Mừng theo Thánh Luca 2, 4-7"
                            className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Độ khó
                          </label>
                          <select
                            value={activeQuestion.difficulty}
                            onChange={(e) =>
                              updateActiveQuestion({
                                difficulty: e.target.value as DifficultyLevel,
                              })
                            }
                            aria-label="Độ khó câu hỏi"
                            className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800"
                          >
                            <option value="Dễ">Dễ</option>
                            <option value="Trung bình">Trung bình</option>
                            <option value="Khó">Khó</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Question Preview Modal */}
      <QuestionPreviewModal
        open={previewIndex !== null}
        question={previewIndex !== null ? questions[previewIndex] : null}
        questionNumber={(previewIndex ?? 0) + 1}
        onClose={() => setPreviewIndex(null)}
      />

      {/* Delete Question Confirm Modal */}
      <DeleteConfirmModal
        open={deleteTargetIndex !== null}
        title={`Xóa câu hỏi số ${(deleteTargetIndex ?? 0) + 1}?`}
        description="Câu hỏi này sẽ bị xóa khỏi danh sách và không thể hoàn tác."
        confirmLabel="Xóa câu hỏi"
        onConfirm={handleConfirmDeleteQuestion}
        onCancel={() => setDeleteTargetIndex(null)}
      />
    </div>
  );
};
