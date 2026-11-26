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
  A: 'bg-[#B9DDEB] text-[#234354] border border-[#8CBAD0]',
  B: 'bg-[#EFCBD1] text-[#5C2D36] border border-[#DAA3AD]',
  C: 'bg-[#F5DE9B] text-[#543D14] border border-[#DFC06B]',
  D: 'bg-[#C7D9B7] text-[#284A24] border border-[#A5BF90]',
};

export const QuizEditorPage: React.FC<QuizEditorPageProps> = ({
  initialQuiz,
  categories,
  onSaveQuiz,
  onSaveAndPlay,
  onAddCustomCategory,
  onBack,
}) => {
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

  const [showMetaDetails, setShowMetaDetails] = useState(false);
  const [showAdvancedQuestion, setShowAdvancedQuestion] = useState(false);
  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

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
    PRESET_COVERS.find((p) => p.url === coverImage)?.label || 'Ảnh tải lên';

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
    <div className="min-h-screen bg-[#FFF9EE] text-[#3D2C1E]">
      {/* Sticky Minimal Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-[#FFFCF7]/95 backdrop-blur border-b border-[#E5D5BE]">
        <div className="mx-auto max-w-6xl h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Quay lại</span>
            </Button>

            <div className="min-w-0">
              <h1 className="font-serif text-sm sm:text-base font-bold text-[#3D2C1E] truncate">
                {initialQuiz ? 'Chỉnh sửa bộ câu hỏi' : 'Tạo bộ câu hỏi mới'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-[#7A6352]">
                <span>
                  {validCount}/{questions.length} câu hợp lệ
                </span>
                {saveMessage && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-[#3B6E45] font-medium">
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
                <div className="text-xs font-medium text-[#4A382B] space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      setPreviewIndex(activeIndex);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#7A6352]" />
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
        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 px-4 py-3 text-sm font-semibold text-[#7A222E]"
          >
            <AlertCircle className="w-4 h-4 text-[#A63434] shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Compact Quiz Info Bar + Expandable Cover / Details */}
        <section className="sb-card p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="quiz-title-input"
                className="block text-xs font-semibold text-[#5B4636] mb-1"
              >
                Tên bộ câu hỏi <span className="text-[#A63434]">*</span>
              </label>
              <input
                id="quiz-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Đố vui Giáo lý Khai Tâm"
                className="sb-input h-10 font-semibold"
              />
            </div>

            <div className="md:col-span-4">
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="quiz-category-select"
                  className="block text-xs font-semibold text-[#5B4636]"
                >
                  Chủ đề <span className="text-[#A63434]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowCustomCategoryInput((v) => !v)}
                  className="text-xs font-semibold text-[#9A7438] hover:underline inline-flex items-center gap-1"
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
                    className="sb-input flex-1 h-10"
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
                  className="sb-input h-10 font-medium"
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
                  className="h-10 w-14 shrink-0 rounded-lg object-cover border border-[#DECBB2]"
                />
                <button
                  type="button"
                  onClick={() => setShowMetaDetails((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DECBB2] bg-[#F5E9D5]/70 hover:bg-[#F5E9D5] px-3 py-2 text-xs font-semibold text-[#4A382B] transition-colors"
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
            <div className="pt-4 border-t border-[#EFE3D2] grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="quiz-desc-input"
                    className="block text-xs font-semibold text-[#5B4636] mb-1"
                  >
                    Mô tả ngắn
                  </label>
                  <input
                    id="quiz-desc-input"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Giới thiệu ngắn gọn nội dung bộ câu hỏi..."
                    className="sb-input h-9"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                    Độ tuổi đề xuất
                  </label>
                  <select
                    value={recommendedAge}
                    onChange={(e) =>
                      setRecommendedAge(e.target.value as AgeGroup)
                    }
                    className="sb-input h-9 text-xs font-medium"
                  >
                    <option value="7–10 tuổi (Chung)">7–10 tuổi (Chung)</option>
                    <option value="7–8 tuổi (Khai tâm)">7–8 tuổi (Khai tâm)</option>
                    <option value="8–9 tuổi (Rước lễ)">8–9 tuổi (Rước lễ)</option>
                    <option value="9–10 tuổi (Thêm sức)">9–10 tuổi (Thêm sức)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                    Độ khó chung
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as DifficultyLevel)
                    }
                    className="sb-input h-9 text-xs font-medium"
                  >
                    <option value="Dễ">Dễ</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Khó">Khó</option>
                  </select>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5B4636]">
                    Chọn ảnh đại diện ({selectedCoverLabel})
                  </span>
                  <label className="cursor-pointer text-xs font-semibold text-[#9A7438] hover:underline inline-flex items-center gap-1">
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
                            ? 'border-[#5B4636] bg-[#F5E9D5] ring-1 ring-[#5B4636]'
                            : 'border-[#DECBB2] bg-[#FFFCF7] hover:border-[#C7A46A]'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-9 w-full rounded object-cover"
                        />
                        <span className="mt-1 block text-[10px] font-medium text-[#5B4636] truncate">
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

        {/* Clean 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Question List */}
          <aside className="lg:col-span-4 sb-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#3D2C1E]">
                  Danh sách câu hỏi ({questions.length})
                </h2>
                <p className="text-[11px] text-[#7A6352]">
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
          <main className="lg:col-span-8 sb-card p-5 sm:p-6 space-y-5">
            {activeQuestion && (
              <>
                <div className="flex items-center justify-between border-b border-[#EFE3D2] pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B4636] text-sm font-bold text-[#FFF9EE]">
                      {activeIndex + 1}
                    </span>
                    <div>
                      <h2 className="font-serif text-base font-bold text-[#3D2C1E]">
                        Câu hỏi số {activeIndex + 1}
                      </h2>
                      <p className="text-xs text-[#7A6352]">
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
                    className="block text-xs font-semibold text-[#5B4636] mb-1.5"
                  >
                    Nội dung câu hỏi <span className="text-[#A63434]">*</span>
                  </label>
                  <textarea
                    id="question-content-input"
                    rows={3}
                    value={activeQuestion.content}
                    onChange={(e) =>
                      updateActiveQuestion({ content: e.target.value })
                    }
                    placeholder="Nhập câu hỏi giáo lý rõ ràng cho các em thiếu nhi..."
                    className="sb-input p-3.5 text-base font-semibold placeholder:font-normal"
                  />
                  {activeValidation.errors.content && (
                    <p className="mt-1 text-xs font-medium text-[#A63434]">
                      {activeValidation.errors.content}
                    </p>
                  )}
                </div>

                {/* 4 Clean Answer Options */}
                <div>
                  <label className="block text-xs font-semibold text-[#5B4636] mb-2">
                    Bốn đáp án & Chọn 1 đáp án đúng{' '}
                    <span className="text-[#A63434]">*</span>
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
                              ? 'border-[#5E8D56] bg-[#C7D9B7]/35 ring-1 ring-[#5E8D56]'
                              : 'border-[#DECBB2] bg-[#FFF9EE]/65'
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
                                  ? 'bg-[#3B6E45] text-[#FFF9EE]'
                                  : 'bg-[#FFFCF7] text-[#5B4636] border border-[#DECBB2] hover:border-[#5E8D56] hover:text-[#284A24]'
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
                            className="sb-input h-9 font-medium"
                          />
                          {errMsg && (
                            <p className="mt-1 text-[11px] font-medium text-[#A63434]">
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
                  <label className="block text-xs font-semibold text-[#5B4636] mb-1.5">
                    Lời giải thích khi công bố đáp án (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={activeQuestion.explanation || ''}
                    onChange={(e) =>
                      updateActiveQuestion({ explanation: e.target.value })
                    }
                    placeholder="Ví dụ: Chúa Giêsu sinh ra tại hang đá Bêlem..."
                    className="sb-input h-10"
                  />
                </div>

                {activeQuestion.imageUrl &&
                  !showAdvancedQuestion &&
                  !hasAdvancedValues && (
                    <img
                      src={activeQuestion.imageUrl}
                      alt="Demo hình minh họa câu hỏi"
                      data-testid="question-image-preview"
                      className="h-16 rounded-lg border border-[#DECBB2] object-contain"
                    />
                  )}

                {/* Collapsible Advanced Options */}
                <div className="rounded-xl border border-[#DECBB2] bg-[#FFF9EE]/70">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedQuestion((v) => !v)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]/60 rounded-xl transition-colors"
                  >
                    <span>
                      Tùy chọn nâng cao (Hình minh họa, Trích dẫn Kinh Thánh, Độ khó)
                    </span>
                    {showAdvancedQuestion || hasAdvancedValues ? (
                      <ChevronUp className="w-4 h-4 text-[#7A6352]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#7A6352]" />
                    )}
                  </button>

                  {(showAdvancedQuestion || hasAdvancedValues) && (
                    <div className="px-4 pb-4 pt-2 border-t border-[#EFE3D2] space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#5B4636]">
                            Hình minh họa câu hỏi
                          </span>
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer rounded-lg border border-[#DECBB2] bg-[#FFFCF7] hover:bg-[#F5E9D5] px-2.5 py-1 text-xs font-semibold text-[#5B4636] inline-flex items-center gap-1">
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
                                className="inline-flex items-center gap-1 rounded-lg bg-[#EFCBD1]/55 hover:bg-[#EFCBD1] px-2.5 py-1 text-xs font-semibold text-[#7A222E]"
                              >
                                <X className="w-3.5 h-3.5" />
                                Xóa ảnh
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 items-center">
                          <div className="w-full sm:w-36 h-20 shrink-0 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] flex items-center justify-center overflow-hidden">
                            {activeQuestion.imageUrl ? (
                              <img
                                src={activeQuestion.imageUrl}
                                alt="Demo hình minh họa câu hỏi"
                                data-testid="question-image-preview"
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <span className="text-[11px] text-[#9A8573]">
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
                                      ? 'border-[#5B4636] bg-[#F5E9D5]'
                                      : 'border-[#DECBB2] bg-[#FFFCF7] hover:border-[#C7A46A]'
                                  }`}
                                >
                                  <img
                                    src={preset.url}
                                    alt={preset.label}
                                    className="h-7 w-full rounded object-cover"
                                  />
                                  <span className="mt-0.5 block text-[10px] font-medium text-[#5B4636] truncate">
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
                          <label className="block text-xs font-semibold text-[#5B4636] mb-1">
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
                            className="sb-input h-9"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#5B4636] mb-1">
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
                            className="sb-input h-9 text-xs font-medium"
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

      <QuestionPreviewModal
        open={previewIndex !== null}
        question={previewIndex !== null ? questions[previewIndex] : null}
        questionNumber={(previewIndex ?? 0) + 1}
        onClose={() => setPreviewIndex(null)}
      />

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
