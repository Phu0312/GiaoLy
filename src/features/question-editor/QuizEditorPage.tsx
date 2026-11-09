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
  Sparkles,
  Image as ImageIcon,
  BookOpen,
  Play,
  FolderPlus,
  LayoutList,
  Columns,
  Trash2,
  Copy,
  X,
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

  // Custom Category input
  const [showCustomCategoryInput, setShowCustomCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Editor View Mode: 'split' (Single Question Card Editor) or 'continuous' (All Questions Inline on Web)
  const [editorMode, setEditorMode] = useState<'split' | 'continuous'>('split');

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
        setSaveMessage('Đã tự động lưu trên trình duyệt');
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
    'Ảnh tải lên từ máy';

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

  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= questions.length) return;
    setQuestions((items) => arrayMove(items, index, target));
    setActiveIndex(target);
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
      setSaveMessage('Đã lưu bộ câu hỏi thành công!');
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

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-4">
      {/* Top Sticky Action Bar */}
      <header className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#BDE7FF] bg-white/95 backdrop-blur-md px-4 py-2.5 shadow-cute mb-4">
        <div className="flex items-center gap-2.5">
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </Button>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-800">
              {initialQuiz
                ? 'Chỉnh sửa bộ câu hỏi trên web'
                : 'Tạo bộ câu hỏi giáo lý mới'}
            </h1>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span>
                Đã tạo:{' '}
                <strong className="text-sky-700">
                  {questions.length} câu hỏi
                </strong>{' '}
                ({validCount}/{questions.length} hợp lệ)
              </span>
              {saveMessage && (
                <>
                  <span>•</span>
                  <span className="text-emerald-600 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {saveMessage}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Switch between Single-Card Editor and All-in-one Web List Editor */}
          <div className="inline-flex rounded-xl border-2 border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setEditorMode('split')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition-all ${
                editorMode === 'split'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Soạn từng câu
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('continuous')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition-all ${
                editorMode === 'continuous'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              Soạn nhanh cả trang
            </button>
          </div>

          <Button
            type="button"
            variant="pastelYellow"
            size="sm"
            onClick={() => setPreviewIndex(activeIndex)}
          >
            <Eye className="w-4 h-4" />
            Xem trước câu {activeIndex + 1}
          </Button>

          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={isSaving}
            onClick={handleSave}
          >
            <Save className="w-4 h-4" />
            Lưu bộ câu hỏi
          </Button>

          <Button
            type="button"
            variant="emerald"
            size="sm"
            disabled={isSaving}
            onClick={handleSaveAndPlayNow}
          >
            <Play className="w-4 h-4 fill-current" />
            Lưu & Chơi ngay
          </Button>
        </div>
      </header>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2.5 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-sm font-extrabold text-rose-800 shadow-sm"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Quiz Metadata Section with Live Cover Image Preview */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 sm:p-5 shadow-sm mb-4">
        <h2 className="flex items-center gap-1.5 text-sm font-black text-slate-800 uppercase tracking-wide mb-3">
          <Sparkles className="w-4 h-4 text-amber-500" />
          1. Thông tin Bộ câu hỏi
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quiz-title-input"
                  className="block text-xs font-extrabold text-slate-700 mb-1"
                >
                  Tên bộ câu hỏi <span className="text-rose-500">*</span>
                </label>
                <input
                  id="quiz-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Đố vui Chúa Giêsu yêu thương thiếu nhi"
                  className="w-full rounded-xl border-2 border-slate-200 px-3.5 py-2 text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="quiz-category-select"
                    className="block text-xs font-extrabold text-slate-700"
                  >
                    Chủ đề giáo lý <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCustomCategoryInput((v) => !v)}
                    className="text-xs font-extrabold text-sky-600 hover:underline flex items-center gap-1"
                  >
                    <FolderPlus className="w-3 h-3" />
                    + Tạo chủ đề mới
                  </button>
                </div>

                {showCustomCategoryInput ? (
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Nhập tên chủ đề tùy chỉnh..."
                      className="flex-1 rounded-xl border-2 border-sky-300 px-3 py-1.5 text-sm font-bold focus:outline-none"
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
                    className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor="quiz-desc-input"
                  className="block text-xs font-extrabold text-slate-700 mb-1"
                >
                  Mô tả ngắn
                </label>
                <input
                  id="quiz-desc-input"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Giới thiệu ngắn gọn bài học..."
                  className="w-full rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Độ tuổi đề xuất
                </label>
                <select
                  value={recommendedAge}
                  onChange={(e) =>
                    setRecommendedAge(e.target.value as AgeGroup)
                  }
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
                >
                  <option value="7–10 tuổi (Chung)">7–10 tuổi (Chung)</option>
                  <option value="7–8 tuổi (Khai tâm)">7–8 tuổi (Khai tâm)</option>
                  <option value="8–9 tuổi (Rước lễ)">8–9 tuổi (Rước lễ)</option>
                  <option value="9–10 tuổi (Thêm sức)">9–10 tuổi (Thêm sức)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Độ khó chung
                </label>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as DifficultyLevel)
                  }
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
                >
                  <option value="Dễ">Dễ</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Khó">Khó</option>
                </select>
              </div>
            </div>
          </div>

          {/* Cover Image Selector + Live Selected Cover Preview */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-extrabold text-slate-700">
                Ảnh đại diện bộ câu hỏi
              </label>
              <label className="cursor-pointer text-xs font-extrabold text-sky-600 hover:underline flex items-center gap-1">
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

            <div className="flex flex-col sm:flex-row gap-3 items-stretch">
              {/* Live Cover Image Preview Frame */}
              <div className="relative sm:w-40 shrink-0 overflow-hidden rounded-2xl border-2 border-sky-300 bg-[#BDE7FF]/25 shadow-sm flex flex-col">
                <div className="h-24 w-full overflow-hidden bg-white">
                  <img
                    src={coverImage || CUTE_ILLUSTRATIONS.jesusGoodShepherd}
                    alt={`Demo ảnh đại diện: ${selectedCoverLabel}`}
                    data-testid="cover-image-preview"
                    className="h-full w-full object-cover transition-all duration-200"
                  />
                </div>
                <div className="bg-white/95 px-2 py-1 text-center border-t border-sky-100">
                  <span className="block text-[10px] font-black text-sky-800 truncate">
                    ✓ {selectedCoverLabel}
                  </span>
                </div>
              </div>

              {/* 6 Preset Cover Buttons with Mini Thumbnails */}
              <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {PRESET_COVERS.map((preset) => {
                  const isSelected = coverImage === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCoverImage(preset.url)}
                      className={`group flex flex-col items-center rounded-xl border-2 p-1 text-center transition-all ${
                        isSelected
                          ? 'border-sky-500 bg-[#BDE7FF]/45 text-sky-950 shadow-sm ring-2 ring-sky-200'
                          : 'border-slate-200 bg-white hover:border-sky-300 text-slate-600'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-9 w-full rounded-lg object-cover mb-1"
                      />
                      <span className="w-full text-[10px] font-extrabold truncate px-0.5">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MODE 1: SPLIT VIEW (Left Question List + Right Active Question Form) */}
      {editorMode === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Sidebar: Sortable Questions List */}
          <aside className="lg:col-span-4 rounded-3xl border-2 border-slate-200 bg-white p-3.5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800">
                  Danh sách câu hỏi ({questions.length})
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Bấm chọn câu để sửa hoặc kéo thả ⋮⋮ để đổi thứ tự
                </p>
              </div>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={handleAddQuestion}
              >
                <Plus className="w-4 h-4" />
                Thêm câu
              </Button>
            </div>

            <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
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
                      total={questions.length}
                      isActive={idx === activeIndex}
                      onSelect={() => setActiveIndex(idx)}
                      onDuplicate={() => handleDuplicateQuestion(idx)}
                      onDelete={() => setDeleteTargetIndex(idx)}
                      onPreview={() => setPreviewIndex(idx)}
                      onMoveUp={() => handleMoveQuestion(idx, 'up')}
                      onMoveDown={() => handleMoveQuestion(idx, 'down')}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </div>

            <Button
              type="button"
              variant="pastelBlue"
              className="w-full"
              onClick={handleAddQuestion}
            >
              <Plus className="w-4 h-4" />
              Thêm câu hỏi mới (Câu {questions.length + 1})
            </Button>
          </aside>

          {/* Right Panel: Active Question Form */}
          <main className="lg:col-span-8 rounded-3xl border-2 border-[#BDE7FF] bg-white p-4 sm:p-6 shadow-sm space-y-4">
            {activeQuestion && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-base font-black text-white shadow-sm">
                      {activeIndex + 1}
                    </span>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-800">
                        Soạn Câu hỏi số {activeIndex + 1} trực tiếp trên web
                      </h3>
                      <p className="text-xs font-bold text-slate-500">
                        Nhập câu hỏi, 4 đáp án A/B/C/D và bấm chọn 1 đáp án đúng
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={activeQuestion.difficulty}
                      onChange={(e) =>
                        updateActiveQuestion({
                          difficulty: e.target.value as DifficultyLevel,
                        })
                      }
                      aria-label="Độ khó câu hỏi"
                      className="rounded-xl border-2 border-slate-200 px-2.5 py-1 text-xs font-extrabold text-slate-700"
                    >
                      <option value="Dễ">Độ khó: Dễ</option>
                      <option value="Trung bình">Độ khó: Trung bình</option>
                      <option value="Khó">Độ khó: Khó</option>
                    </select>
                  </div>
                </div>

                {/* Question Text & Optional Illustration with Live Demo */}
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="question-content-input"
                      className="block text-xs font-extrabold text-slate-700 uppercase mb-1"
                    >
                      Nội dung câu hỏi <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="question-content-input"
                      rows={2}
                      value={activeQuestion.content}
                      onChange={(e) =>
                        updateActiveQuestion({ content: e.target.value })
                      }
                      placeholder="Nhập câu hỏi giáo lý rõ ràng, ngắn gọn cho các em thiếu nhi..."
                      className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50/40 p-3 text-base font-extrabold text-slate-800 focus:border-sky-400 focus:bg-white focus:outline-none"
                    />
                    {activeValidation.errors.content && (
                      <p className="mt-1 text-xs font-bold text-rose-600">
                        {activeValidation.errors.content}
                      </p>
                    )}
                  </div>

                  {/* Optional Image Illustration with Live Demo Preview */}
                  <div className="rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/30 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                        <ImageIcon className="w-4 h-4 text-sky-500" />
                        <span>Hình minh họa câu hỏi (Tùy chọn):</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer rounded-xl bg-sky-500 hover:bg-sky-600 px-3 py-1 text-xs font-extrabold text-white shadow-sm transition-colors flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5" />
                          + Tải ảnh từ máy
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
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-100 hover:bg-rose-200 px-2.5 py-1 text-xs font-extrabold text-rose-700 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            Bỏ chọn ảnh
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 items-center">
                      {/* Live Question Image Preview Box */}
                      <div className="w-full sm:w-44 h-24 shrink-0 rounded-2xl border-2 border-sky-200 bg-white flex flex-col items-center justify-center overflow-hidden shadow-sm">
                        {activeQuestion.imageUrl ? (
                          <img
                            src={activeQuestion.imageUrl}
                            alt="Demo hình minh họa câu hỏi"
                            data-testid="question-image-preview"
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <div className="text-center px-2">
                            <ImageIcon className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                            <span className="text-[11px] font-bold text-slate-400 block">
                              Chưa chọn ảnh minh họa
                            </span>
                          </div>
                        )}
                      </div>

                      {/* 6 Preset Illustration Buttons with Thumbnails */}
                      <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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
                              className={`flex items-center gap-2 rounded-xl border-2 p-1.5 text-left transition-all ${
                                isSelected
                                  ? 'border-sky-500 bg-[#BDE7FF]/50 text-sky-950 font-black shadow-sm ring-2 ring-sky-200'
                                  : 'border-slate-200 bg-white hover:border-sky-300 text-slate-700 font-bold'
                              }`}
                            >
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="h-8 w-11 shrink-0 rounded-lg object-cover border border-slate-100"
                              />
                              <span className="text-[11px] leading-tight line-clamp-2">
                                {preset.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Answer Options A, B, C, D */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-extrabold text-slate-700 uppercase">
                      4 Đáp án lựa chọn & Tích chọn 1 đáp án đúng{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-xs font-extrabold text-emerald-700 bg-[#CFF5D2] px-2.5 py-0.5 rounded-full">
                      Đáp án đúng: {activeQuestion.correctAnswer}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'A' as OptionKey,
                          field: 'optionA' as const,
                          label: 'Đáp án A',
                          bg: 'bg-[#BDE7FF]/35',
                          border: 'border-sky-300',
                          badge: 'bg-sky-500 text-white',
                        },
                        {
                          key: 'B' as OptionKey,
                          field: 'optionB' as const,
                          label: 'Đáp án B',
                          bg: 'bg-[#FFD6E7]/35',
                          border: 'border-pink-300',
                          badge: 'bg-pink-500 text-white',
                        },
                        {
                          key: 'C' as OptionKey,
                          field: 'optionC' as const,
                          label: 'Đáp án C',
                          bg: 'bg-[#FFF1B8]/45',
                          border: 'border-amber-300',
                          badge: 'bg-amber-500 text-white',
                        },
                        {
                          key: 'D' as OptionKey,
                          field: 'optionD' as const,
                          label: 'Đáp án D',
                          bg: 'bg-[#E5D5FF]/35',
                          border: 'border-purple-300',
                          badge: 'bg-purple-500 text-white',
                        },
                      ] as const
                    ).map((opt) => {
                      const isCorrect =
                        activeQuestion.correctAnswer === opt.key;
                      const value = activeQuestion[opt.field];
                      const errMsg = activeValidation.errors[opt.field];

                      return (
                        <div
                          key={opt.key}
                          className={`rounded-2xl border-2 p-3 transition-all ${
                            isCorrect
                              ? 'border-emerald-500 bg-[#CFF5D2]/40 ring-2 ring-emerald-300'
                              : `${opt.bg} ${opt.border}`
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-black ${opt.badge}`}
                              >
                                {opt.key}
                              </span>
                              <span className="text-xs font-extrabold text-slate-700">
                                {opt.label}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                updateActiveQuestion({ correctAnswer: opt.key })
                              }
                              aria-label={`Chọn ${opt.key} làm đáp án đúng`}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold transition-colors ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'bg-white/80 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800 border border-slate-200'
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
                            placeholder={`Nhập nội dung đáp án ${opt.key}...`}
                            aria-label={`Nội dung đáp án ${opt.key}`}
                            className="w-full rounded-xl border-2 border-white/80 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
                          />
                          {errMsg && (
                            <p className="mt-1 text-[11px] font-bold text-rose-600">
                              {errMsg}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Explanation & Bible Verse */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="flex items-center gap-1 text-xs font-extrabold text-slate-700 mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Lời giải thích giáo lý (Tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={activeQuestion.explanation || ''}
                      onChange={(e) =>
                        updateActiveQuestion({ explanation: e.target.value })
                      }
                      placeholder="Giải thích thêm khi công bố đáp án..."
                      className="w-full rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1 text-xs font-extrabold text-slate-700 mb-1">
                      <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                      Trích dẫn Kinh Thánh / Giáo lý (Tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={activeQuestion.bibleVerse || ''}
                      onChange={(e) =>
                        updateActiveQuestion({ bibleVerse: e.target.value })
                      }
                      placeholder="Ví dụ: Tin Mừng theo Thánh Luca 2, 4-7"
                      className="w-full rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Quick Footer inside Editor Card */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-500">
                    Đang ở câu {activeIndex + 1} / {questions.length}
                  </span>
                  <Button
                    type="button"
                    variant="pastelBlue"
                    size="sm"
                    onClick={handleAddQuestion}
                  >
                    <Plus className="w-4 h-4" />
                    Thêm tiếp câu số {questions.length + 1}
                  </Button>
                </div>
              </>
            )}
          </main>
        </div>
      ) : (
        /* MODE 2: CONTINUOUS ALL-ON-WEB LIST EDITOR */
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const qVal = validateQuestionInput(q);
            return (
              <div
                key={q.localId}
                className="rounded-3xl border-2 border-[#BDE7FF] bg-white p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500 text-sm font-black text-white">
                      {idx + 1}
                    </span>
                    <span className="text-base font-black text-slate-800">
                      Câu hỏi số {idx + 1}
                    </span>
                    {qVal.valid ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">
                        ✓ Đã đủ thông tin (Đáp án đúng: {q.correctAnswer})
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
                        Chưa nhập đủ câu hỏi / 4 đáp án
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewIndex(idx)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Xem trước
                    </Button>
                    <Button
                      type="button"
                      variant="pastelYellow"
                      size="sm"
                      onClick={() => handleDuplicateQuestion(idx)}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Nhân bản
                    </Button>
                    <Button
                      type="button"
                      variant="pastelPink"
                      size="sm"
                      onClick={() => setDeleteTargetIndex(idx)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                      Xóa
                    </Button>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={q.content}
                    onChange={(e) =>
                      updateQuestionAt(idx, { content: e.target.value })
                    }
                    placeholder={`Nhập nội dung câu hỏi số ${idx + 1}...`}
                    className="w-full rounded-xl border-2 border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm sm:text-base font-extrabold text-slate-800 focus:border-sky-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(
                    [
                      { key: 'A' as OptionKey, field: 'optionA' as const },
                      { key: 'B' as OptionKey, field: 'optionB' as const },
                      { key: 'C' as OptionKey, field: 'optionC' as const },
                      { key: 'D' as OptionKey, field: 'optionD' as const },
                    ] as const
                  ).map((opt) => {
                    const isCorrect = q.correctAnswer === opt.key;
                    return (
                      <div
                        key={opt.key}
                        className={`rounded-xl border-2 p-2.5 ${
                          isCorrect
                            ? 'border-emerald-500 bg-[#CFF5D2]/40'
                            : 'border-slate-200 bg-slate-50/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black text-slate-700">
                            Đáp án {opt.key}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestionAt(idx, { correctAnswer: opt.key })
                            }
                            className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                              isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-emerald-50'
                            }`}
                          >
                            {isCorrect ? '✓ Đúng' : 'Chọn đúng'}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={q[opt.field]}
                          onChange={(e) =>
                            updateQuestionAt(idx, {
                              [opt.field]: e.target.value,
                            })
                          }
                          placeholder={`Nhập đáp án ${opt.key}...`}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm font-bold text-slate-800 focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={q.explanation || ''}
                    onChange={(e) =>
                      updateQuestionAt(idx, { explanation: e.target.value })
                    }
                    placeholder="Lời giải thích ngắn (tùy chọn)..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={q.bibleVerse || ''}
                    onChange={(e) =>
                      updateQuestionAt(idx, { bibleVerse: e.target.value })
                    }
                    placeholder="Trích dẫn Kinh Thánh / Giáo lý (tùy chọn)..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}

          <div className="flex justify-center pt-2">
            <Button
              type="button"
              variant="default"
              size="lg"
              onClick={handleAddQuestion}
              className="px-8"
            >
              <Plus className="w-5 h-5" />
              Thêm câu hỏi số {questions.length + 1} trực tiếp trên trang
            </Button>
          </div>
        </div>
      )}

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
        description="Bạn có chắc chắn muốn xóa câu hỏi này khỏi danh sách không? Hành động này không thể hoàn tác."
        confirmLabel="Xóa câu hỏi"
        onConfirm={handleConfirmDeleteQuestion}
        onCancel={() => setDeleteTargetIndex(null)}
      />
    </div>
  );
};
