import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { DifficultyLevel, OptionKey } from '@/types/quiz';
import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
  ExtractedPageResult,
  RegenerateAction,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PRESET_COVERS } from '@/assets/illustrations';
import {
  findDuplicateQuestionIndices,
  validateAiDraftQuestion,
} from './aiQuizValidation';
import { SourceEvidenceModal } from './SourceEvidenceModal';

interface Step3ReviewAndSaveProps {
  config: AiQuizConfig;
  questions: AiGeneratedQuestionDraft[];
  extractedPages: ExtractedPageResult[];
  uploadedPages: UploadedSourcePage[];
  regeneratingId: string | null;
  generatingImageId?: string | null;
  isSaving: boolean;
  saveError: string | null;
  onChangeQuestions: (next: AiGeneratedQuestionDraft[]) => void;
  onRequestRegenerate: (
    localId: string,
    action: RegenerateAction,
    confirmOverwriteManual?: boolean
  ) => void;
  onRequestGenerateImage?: (localId: string) => void;
  onBackToStep2: () => void;
  onSaveQuiz: () => void;
  onSaveAndPlay: () => void;
}

type FilterMode = 'all' | 'needs_review' | 'Dễ' | 'Trung bình' | 'Khó';

const DIFFICULTIES: DifficultyLevel[] = ['Dễ', 'Trung bình', 'Khó'];
const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const Step3ReviewAndSave: React.FC<Step3ReviewAndSaveProps> = ({
  config,
  questions,
  extractedPages,
  uploadedPages,
  regeneratingId,
  generatingImageId = null,
  isSaving,
  saveError,
  onChangeQuestions,
  onRequestRegenerate,
  onRequestGenerateImage,
  onBackToStep2,
  onSaveQuiz,
  onSaveAndPlay,
}) => {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sourceModalQuestion, setSourceModalQuestion] =
    useState<AiGeneratedQuestionDraft | null>(null);
  const [pendingOverwriteConfirm, setPendingOverwriteConfirm] = useState<{
    question: AiGeneratedQuestionDraft;
    action: RegenerateAction;
  } | null>(null);
  const [imagePickerOpenId, setImagePickerOpenId] = useState<string | null>(
    null
  );

  const duplicateIndices = useMemo(
    () => findDuplicateQuestionIndices(questions),
    [questions]
  );

  const counts = useMemo(() => {
    const easy = questions.filter((q) => q.difficulty === 'Dễ').length;
    const medium = questions.filter((q) => q.difficulty === 'Trung bình').length;
    const hard = questions.filter((q) => q.difficulty === 'Khó').length;
    const needsReview = questions.filter(
      (q) => q.reviewStatus === 'needs_review'
    ).length;
    return { easy, medium, hard, needsReview };
  }, [questions]);

  const visibleEntries = useMemo(() => {
    return questions
      .map((q, index) => ({ q, index }))
      .filter(({ q }) => {
        if (filterMode === 'all') return true;
        if (filterMode === 'needs_review') {
          return q.reviewStatus === 'needs_review';
        }
        return q.difficulty === filterMode;
      });
  }, [questions, filterMode]);

  const updateQuestion = (
    localId: string,
    patch: Partial<AiGeneratedQuestionDraft>,
    markManualEdit = true
  ) => {
    onChangeQuestions(
      questions.map((q) =>
        q.localId === localId
          ? {
              ...q,
              ...patch,
              manuallyEdited: markManualEdit ? true : q.manuallyEdited,
            }
          : q
      )
    );
  };

  const handleAddManualQuestion = () => {
    const manual: AiGeneratedQuestionDraft = {
      localId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      content: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      explanation: '',
      bibleVerse: '',
      difficulty: 'Dễ',
      points: 10,
      category: config.category,
      imageUrl: '',
      sourcePage: 0,
      sourceBlockId: '',
      sourceExcerpt: '',
      reviewStatus: 'manual',
      evidenceVerified: false,
      qualityWarnings: [],
      manuallyEdited: true,
      aiGenerated: false,
    };
    onChangeQuestions([...questions, manual]);
    setFilterMode('all');
  };

  const handleDuplicateQuestion = (localId: string) => {
    const idx = questions.findIndex((q) => q.localId === localId);
    if (idx < 0) return;
    const src = questions[idx];
    const copy: AiGeneratedQuestionDraft = {
      ...src,
      localId: `copy-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      content: `${src.content} (Bản sao)`,
      manuallyEdited: true,
    };
    const next = [...questions];
    next.splice(idx + 1, 0, copy);
    onChangeQuestions(next);
  };

  const handleDeleteQuestion = (localId: string) => {
    onChangeQuestions(questions.filter((q) => q.localId !== localId));
  };

  const triggerRegenerateClick = (
    question: AiGeneratedQuestionDraft,
    action: RegenerateAction
  ) => {
    if (question.manuallyEdited) {
      setPendingOverwriteConfirm({ question, action });
      return;
    }
    onRequestRegenerate(question.localId, action, false);
  };

  const handleQuestionImageUpload = (
    localId: string,
    file: File | undefined
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (dataUrl) {
        updateQuestion(localId, { imageUrl: dataUrl });
        setImagePickerOpenId(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const allQuestionsValid =
    questions.length > 0 &&
    questions.every((q) => validateAiDraftQuestion(q).valid);

  return (
    <div className="space-y-5">
      {/* Top Summary & Filters */}
      <section className="sb-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="sb-h2">
              {config.quizTitle || 'Bộ câu hỏi giáo lý mới'}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="neutral">Tổng: {questions.length} câu</Badge>
              <Badge variant="success">Dễ: {counts.easy}</Badge>
              <Badge variant="warning">Trung bình: {counts.medium}</Badge>
              <Badge variant="primary">Khó: {counts.hard}</Badge>
              {counts.needsReview > 0 && (
                <Badge variant="danger">
                  Cần kiểm tra: {counts.needsReview}
                </Badge>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddManualQuestion}
          >
            <Plus className="w-4 h-4" />
            Thêm câu thủ công
          </Button>
        </div>

        {duplicateIndices.length > 0 && (
          <div className="rounded-xl border border-[#DFC06B] bg-[#F5DE9B]/45 p-3 text-xs font-medium text-[#5C4112] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#9A631A] shrink-0" />
            <span>
              Phát hiện câu hỏi gần trùng ý ở vị trí:{' '}
              {duplicateIndices.map((idx) => `Câu ${idx + 1}`).join(', ')}. Bạn
              có thể bấm &ldquo;Tạo lại câu này&rdquo; hoặc chỉnh sửa trực tiếp.
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 pt-1">
          {(
            [
              { id: 'all', label: `Tất cả (${questions.length})` },
              {
                id: 'needs_review',
                label: `Cần kiểm tra (${counts.needsReview})`,
              },
              { id: 'Dễ', label: `Dễ (${counts.easy})` },
              { id: 'Trung bình', label: `Trung bình (${counts.medium})` },
              { id: 'Khó', label: `Khó (${counts.hard})` },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold border transition-colors ${
                filterMode === tab.id
                  ? 'bg-[#5B4636] text-[#FFF9EE] border-[#5B4636]'
                  : 'bg-[#FFFCF7] text-[#5B4636] border-[#DECBB2] hover:bg-[#F5E9D5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Question Cards List */}
      <div className="space-y-4">
        {visibleEntries.map(({ q, index }) => {
          const check = validateAiDraftQuestion(q);
          const isRegenBusy = regeneratingId === q.localId;
          const isImagePickerOpen = imagePickerOpenId === q.localId;

          return (
            <article
              key={q.localId}
              data-testid={`ai-question-card-${index}`}
              className={`rounded-2xl border bg-[#FFFCF7] p-4 sm:p-5 shadow-storybook space-y-4 ${
                !check.valid
                  ? 'border-[#DDA8B1]'
                  : q.reviewStatus === 'needs_review'
                    ? 'border-[#DFC06B]'
                    : 'border-[#E5D5BE]'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3D2] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-7 px-2.5 items-center justify-center rounded-lg bg-[#5B4636] text-[#FFF9EE] text-xs font-bold">
                    Câu {index + 1}
                  </span>

                  <select
                    aria-label={`Độ khó câu ${index + 1}`}
                    value={q.difficulty}
                    onChange={(e) =>
                      updateQuestion(q.localId, {
                        difficulty: e.target.value as DifficultyLevel,
                      })
                    }
                    className="h-7 rounded-lg border border-[#DECBB2] bg-[#F5E9D5]/70 px-2 text-xs font-semibold text-[#3D2C1E]"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuestion(
                        q.localId,
                        {
                          reviewStatus:
                            q.reviewStatus === 'verified'
                              ? 'needs_review'
                              : 'verified',
                        },
                        false
                      )
                    }
                    title="Bấm để đổi trạng thái duyệt"
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                      q.reviewStatus === 'verified'
                        ? 'bg-[#C7D9B7]/65 text-[#284A24] border-[#A7C192]'
                        : q.reviewStatus === 'manual'
                          ? 'bg-[#B9DDEB]/55 text-[#234354] border-[#96C6DA]'
                          : 'bg-[#F5DE9B]/70 text-[#5C4112] border-[#DFC06B]'
                    }`}
                  >
                    {q.reviewStatus === 'verified' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã duyệt
                      </>
                    ) : q.reviewStatus === 'manual' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Soạn thủ công
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Cần kiểm tra
                      </>
                    )}
                  </button>

                  {q.sourcePage > 0 && (
                    <Badge variant="neutral">
                      {q.sourceBlockId.match(/^l(\d+)-s(\d+)$/)
                        ? `Bài ${q.sourceBlockId.match(/^l(\d+)-s(\d+)$/)?.[1]} · Slide ${q.sourceBlockId.match(/^l(\d+)-s(\d+)$/)?.[2]}`
                        : q.sourceBlockId.match(/^l\d+-b\d+$/)
                          ? extractedPages.find(
                              (page) => page.pageNumber === q.sourcePage
                            )?.lessonTitle || `Bài ${q.sourcePage}`
                          : `Trang ${q.sourcePage}`}
                    </Badge>
                  )}

                  {q.manuallyEdited && (
                    <Badge variant="primary">Đã chỉnh sửa tay</Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={`view-source-btn-${index}`}
                    onClick={() => setSourceModalQuestion(q)}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#9A7438]" />
                    Xem nguồn
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateQuestion(q.localId)}
                    title="Nhân bản câu này"
                    className="p-1.5 rounded-lg border border-[#DECBB2] text-[#5B4636] hover:bg-[#F5E9D5]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.localId)}
                    title="Xóa câu này"
                    disabled={questions.length <= 1}
                    className="p-1.5 rounded-lg border border-[#DDA8B1] text-[#A63434] hover:bg-[#EFCBD1]/40 disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Warnings / Errors */}
              {(check.errors.length > 0 || check.warnings.length > 0) && (
                <div className="space-y-1 text-xs">
                  {check.errors.map((err, i) => (
                    <p
                      key={`err-${i}`}
                      className="rounded-lg bg-[#EFCBD1]/55 border border-[#DDA8B1] px-3 py-1.5 font-medium text-[#7A222E]"
                    >
                      • {err}
                    </p>
                  ))}
                  {check.warnings.map((warn, i) => (
                    <p
                      key={`warn-${i}`}
                      className="rounded-lg bg-[#F5DE9B]/55 border border-[#DFC06B] px-3 py-1.5 font-medium text-[#5C4112]"
                    >
                      • {warn}
                    </p>
                  ))}
                </div>
              )}

              {/* Question Text */}
              <div>
                <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                  Nội dung câu hỏi
                </label>
                <textarea
                  rows={2}
                  data-testid={`ai-q-content-${index}`}
                  value={q.content}
                  onChange={(e) =>
                    updateQuestion(q.localId, { content: e.target.value })
                  }
                  placeholder="Nhập câu hỏi giáo lý rõ ràng..."
                  className="sb-input font-medium"
                />
              </div>

              {/* Four Options A / B / C / D */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {OPTION_KEYS.map((key) => {
                  const fieldKey = `option${key}` as
                    | 'optionA'
                    | 'optionB'
                    | 'optionC'
                    | 'optionD';
                  const isCorrect = q.correctAnswer === key;
                  return (
                    <div
                      key={key}
                      className={`flex items-center gap-2 rounded-xl border p-2 ${
                        isCorrect
                          ? 'border-[#7FA878] bg-[#C7D9B7]/35'
                          : 'border-[#DECBB2] bg-[#FFFEFA]'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`ai-q-correct-${index}-${key}`}
                        onClick={() =>
                          updateQuestion(q.localId, { correctAnswer: key })
                        }
                        title={`Chọn ${key} làm đáp án đúng`}
                        className={`h-7 w-7 shrink-0 rounded-lg text-xs font-bold transition-colors ${
                          isCorrect
                            ? 'bg-[#3B6E45] text-[#FFF9EE]'
                            : 'bg-[#F5E9D5] text-[#5B4636] hover:bg-[#EAD8BA]'
                        }`}
                      >
                        {key}
                      </button>
                      <input
                        type="text"
                        data-testid={`ai-q-option-${index}-${key}`}
                        value={q[fieldKey]}
                        onChange={(e) =>
                          updateQuestion(q.localId, {
                            [fieldKey]: e.target.value,
                          })
                        }
                        placeholder={`Nội dung đáp án ${key}`}
                        className="flex-1 bg-transparent text-sm text-[#3D2C1E] focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Explanation & Category */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                    Giải thích ngắn cho thiếu nhi
                  </label>
                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) =>
                      updateQuestion(q.localId, { explanation: e.target.value })
                    }
                    placeholder="Giải thích ngắn vì sao đáp án đúng..."
                    className="sb-input h-9 py-1.5"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                    Chủ đề / Trích dẫn sách
                  </label>
                  <input
                    type="text"
                    value={q.category}
                    onChange={(e) =>
                      updateQuestion(q.localId, { category: e.target.value })
                    }
                    placeholder="Chủ đề câu hỏi"
                    className="sb-input h-9 py-1.5"
                  />
                </div>
              </div>

              {/* Image Preview + AI Regenerate Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EFE3D2]">
                <div className="flex flex-wrap items-center gap-2">
                  {q.imageUrl ? (
                    <div className="flex items-center gap-2 rounded-xl border border-[#DECBB2] bg-[#FFF9EE] p-1.5">
                      <img
                        src={q.imageUrl}
                        alt={`Ảnh minh họa câu ${index + 1}`}
                        data-testid={`ai-q-image-preview-${index}`}
                        className="h-10 w-14 rounded-lg object-cover border border-[#DECBB2]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestion(q.localId, { imageUrl: '' })
                        }
                        className="text-xs font-semibold text-[#A63434] hover:underline px-1.5 inline-flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Bỏ ảnh
                      </button>
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setImagePickerOpenId(
                        isImagePickerOpen ? null : q.localId
                      )
                    }
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    {q.imageUrl ? 'Đổi hình minh họa' : 'Thêm hình minh họa'}
                  </Button>
                  {onRequestGenerateImage && (
                    <Button
                      type="button"
                      variant="pastelBlue"
                      size="sm"
                      disabled={Boolean(generatingImageId) || isSaving}
                      onClick={() => onRequestGenerateImage(q.localId)}
                    >
                      {generatingImageId === q.localId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {generatingImageId === q.localId
                        ? 'Đang vẽ ảnh…'
                        : 'AI vẽ ảnh'}
                    </Button>
                  )}
                </div>

                {/* Single-question AI Actions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="pastelBlue"
                    size="sm"
                    data-testid={`regen-full-btn-${index}`}
                    disabled={Boolean(regeneratingId) || isSaving}
                    onClick={() => triggerRegenerateClick(q, 'regenerate_full')}
                  >
                    {isRegenBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    Tạo lại câu này
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={Boolean(regeneratingId) || isSaving}
                    onClick={() => triggerRegenerateClick(q, 'simpler_wording')}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Viết dễ hiểu hơn
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={Boolean(regeneratingId) || isSaving}
                    onClick={() => triggerRegenerateClick(q, 'new_distractors')}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Tạo đáp án nhiễu mới
                  </Button>
                </div>
              </div>

              {isImagePickerOpen && (
                <div className="rounded-xl border border-[#DECBB2] bg-[#FFF9EE] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#4A382B]">
                      Chọn hình có sẵn hoặc tải ảnh riêng
                    </span>
                    <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B4636] text-[#FFF9EE] px-2.5 py-1 text-xs font-semibold cursor-pointer hover:bg-[#463528]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Tải ảnh từ máy</span>
                      <input
                        type="file"
                        accept="image/*"
                        data-testid={`ai-q-image-input-${index}`}
                        className="hidden"
                        onChange={(e) =>
                          handleQuestionImageUpload(
                            q.localId,
                            e.target.files?.[0]
                          )
                        }
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {PRESET_COVERS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          updateQuestion(q.localId, { imageUrl: preset.url });
                          setImagePickerOpenId(null);
                        }}
                        className="rounded-lg border border-[#DECBB2] bg-[#FFFCF7] p-1 hover:border-[#9A7438] text-left space-y-1"
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-12 object-cover rounded"
                        />
                        <span className="block text-[10px] font-medium text-[#5B4636] truncate">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3 text-xs sm:text-sm font-medium text-[#7A222E]"
        >
          {saveError}
        </div>
      )}

      {/* Sticky Bottom Save Actions */}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-[#DFCCB2] bg-[#FFFCF7]/95 backdrop-blur p-3.5 shadow-storybook-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={isSaving || Boolean(regeneratingId)}
          onClick={onBackToStep2}
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại thiết lập đề
        </Button>

        <div className="flex flex-wrap items-center gap-2.5 justify-end">
          <Button
            type="button"
            variant="outline"
            size="lg"
            data-testid="ai-save-quiz-btn"
            disabled={!allQuestionsValid || isSaving || Boolean(regeneratingId)}
            onClick={onSaveQuiz}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Lưu bộ câu hỏi
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="lg"
            data-testid="ai-save-and-play-btn"
            disabled={!allQuestionsValid || isSaving || Boolean(regeneratingId)}
            onClick={onSaveAndPlay}
          >
            <Play className="w-4 h-4 fill-current" />
            Lưu & Chơi ngay
          </Button>
        </div>
      </div>

      {/* Confirm Before Overwriting Manually Edited Question */}
      {pendingOverwriteConfirm && (
        <div
          data-testid="confirm-overwrite-modal"
          className="fixed inset-0 z-50 bg-[#2C1E14]/55 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FFFCF7] p-5 shadow-storybook-lg border border-[#DECBB2] space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-[#9A631A] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-serif text-base font-bold text-[#3D2C1E]">
                  Xác nhận thay thế câu đã chỉnh sửa
                </h3>
                <p className="text-xs sm:text-sm text-[#5B4636]">
                  Bạn đã chỉnh sửa thủ công câu hỏi này. Khi nhờ AI tạo lại, nội
                  dung bạn vừa sửa ở câu này sẽ được thay bằng phiên bản mới. Các
                  câu hỏi khác vẫn được giữ nguyên.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingOverwriteConfirm(null)}
              >
                Giữ nguyên bản đã sửa
              </Button>
              <Button
                type="button"
                variant="default"
                data-testid="confirm-overwrite-manual-btn"
                onClick={() => {
                  const target = pendingOverwriteConfirm;
                  setPendingOverwriteConfirm(null);
                  onRequestRegenerate(
                    target.question.localId,
                    target.action,
                    true
                  );
                }}
              >
                Đồng ý tạo lại câu này
              </Button>
            </div>
          </div>
        </div>
      )}

      <SourceEvidenceModal
        open={sourceModalQuestion !== null}
        question={sourceModalQuestion}
        extractedPages={extractedPages}
        uploadedPages={uploadedPages}
        onClose={() => setSourceModalQuestion(null)}
      />
    </div>
  );
};
