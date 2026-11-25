import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  KeyRound,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { QuizWithQuestions } from '@/types/quiz';
import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
  AiQuizDraftRecord,
  ExtractedPageResult,
  ExtractionRunMetrics,
  OcrProviderPreference,
  RegenerateAction,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { QuestionFormValues, QuizMetadataFormValues } from '@/utils/validation';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  createEmptyAiDraft,
  deleteAiDraft,
  loadAiDraft,
  saveAiDraft,
} from './aiDraftService';
import {
  MAX_TOTAL_PAGES,
  isPdfFile,
  processImageFile,
  processPdfFile,
  reindexPages,
  rotateUploadedPage,
  validateUploadFiles,
} from './documentProcessor';
import {
  AiClientError,
  extractPagesInBatches,
  generateQuestionsFromContent,
  getStoredAccessCode,
  mergeTokenUsage,
  regenerateSingleQuestion,
  setStoredAccessCode,
} from './aiQuizApiClient';
import { Step1UploadAndExtract } from './Step1UploadAndExtract';
import { Step2QuizConfig } from './Step2QuizConfig';
import { Step3ReviewAndSave } from './Step3ReviewAndSave';
import { OcrComparisonModal } from './OcrComparisonModal';

interface AiQuizWizardPageProps {
  categories: string[];
  onAddCustomCategory: (name: string) => Promise<string>;
  onSaveQuiz: (
    metadata: QuizMetadataFormValues,
    questions: QuestionFormValues[]
  ) => Promise<QuizWithQuestions>;
  onSaveAndPlay: (
    metadata: QuizMetadataFormValues,
    questions: QuestionFormValues[]
  ) => Promise<void>;
  onBack: () => void;
}

const STEPS: Array<{ step: 1 | 2 | 3; label: string }> = [
  { step: 1, label: 'Tải tài liệu' },
  { step: 2, label: 'Thiết lập đề' },
  { step: 3, label: 'Kiểm tra & lưu' },
];

export const AiQuizWizardPage: React.FC<AiQuizWizardPageProps> = ({
  categories,
  onAddCustomCategory,
  onSaveQuiz,
  onSaveAndPlay,
  onBack,
}) => {
  const [draft, setDraft] = useState<AiQuizDraftRecord>(() =>
    createEmptyAiDraft()
  );
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState<
    'idle' | 'saved' | 'error'
  >('idle');

  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState<{
    completed: number;
    total: number;
    label: string;
  } | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractionMetrics, setExtractionMetrics] =
    useState<ExtractionRunMetrics | null>(null);
  const [selectedProvider, setSelectedProvider] =
    useState<OcrProviderPreference>('auto');
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [accessCode, setAccessCode] = useState(() => getStoredAccessCode());
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);
  const [accessCodeDraftInput, setAccessCodeDraftInput] = useState('');
  const [confirmClearDraftOpen, setConfirmClearDraftOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    loadAiDraft().then((saved) => {
      if (!active) return;
      if (
        saved &&
        (saved.pages.length > 0 ||
          saved.extractedPages.length > 0 ||
          saved.questions.length > 0)
      ) {
        setDraft(saved);
        setRestoredDraftBanner(true);
      }
      setDraftLoaded(true);
    });
    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  // Auto-save draft into IndexedDB (debounced, never triggers AI requests)
  useEffect(() => {
    if (!draftLoaded) return;
    if (
      draft.pages.length === 0 &&
      draft.extractedPages.length === 0 &&
      draft.questions.length === 0
    ) {
      return;
    }

    const timer = window.setTimeout(async () => {
      const result = await saveAiDraft(draft);
      setDraftSaveStatus(result.saved ? 'saved' : 'error');
    }, 500);

    return () => window.clearTimeout(timer);
  }, [draft, draftLoaded]);

  // Warn catechist before leaving page while an AI request is actively running
  useEffect(() => {
    const busy = isExtracting || isGenerating || regeneratingId !== null;
    if (!busy) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isExtracting, isGenerating, regeneratingId]);

  const handleFilesSelected = async (files: File[]) => {
    setUploadErrors([]);
    setExtractError(null);

    const { validFiles, errors } = validateUploadFiles(
      files,
      draft.pages.length
    );
    const allErrors = [...errors];

    if (validFiles.length === 0) {
      setUploadErrors(allErrors);
      return;
    }

    setIsProcessingFiles(true);
    const addedPages: UploadedSourcePage[] = [];

    try {
      for (const file of validFiles) {
        const remainingSlots =
          MAX_TOTAL_PAGES - (draft.pages.length + addedPages.length);
        if (remainingSlots <= 0) {
          allErrors.push(
            `Đã đạt giới hạn tối đa ${MAX_TOTAL_PAGES} trang tài liệu.`
          );
          break;
        }

        const startNum = draft.pages.length + addedPages.length + 1;
        if (isPdfFile(file)) {
          try {
            const pdfResult = await processPdfFile(
              file,
              startNum,
              remainingSlots
            );
            addedPages.push(...pdfResult.pages);
            allErrors.push(...pdfResult.warnings);
          } catch {
            allErrors.push(
              `Không thể đọc tệp PDF "${file.name}". Tệp có thể bị khóa mật khẩu hoặc hỏng.`
            );
          }
        } else {
          try {
            const imgPage = await processImageFile(file, startNum);
            addedPages.push(imgPage);
          } catch {
            allErrors.push(`Không thể xử lý ảnh "${file.name}".`);
          }
        }
      }

      if (addedPages.length > 0) {
        setDraft((prev) => ({
          ...prev,
          pages: reindexPages([...prev.pages, ...addedPages]),
        }));
      }
      if (allErrors.length > 0) {
        setUploadErrors(allErrors);
      }
    } finally {
      setIsProcessingFiles(false);
    }
  };

  const handleReorderPages = (nextPages: UploadedSourcePage[]) => {
    setDraft((prev) => ({
      ...prev,
      pages: reindexPages(nextPages),
    }));
  };

  const handleRotatePage = async (pageId: string) => {
    const target = draft.pages.find((p) => p.id === pageId);
    if (!target) return;
    const rotated = await rotateUploadedPage(target, 90);
    setDraft((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? rotated : p)),
    }));
  };

  const handleRemovePage = (pageId: string) => {
    setDraft((prev) => {
      const removed = prev.pages.find((p) => p.id === pageId);
      const nextPages = reindexPages(prev.pages.filter((p) => p.id !== pageId));
      const nextExtracted = removed
        ? prev.extractedPages
            .filter((ep) => ep.pageNumber !== removed.pageNumber)
            .map((ep) => ({
              ...ep,
              pageNumber:
                ep.pageNumber > removed.pageNumber
                  ? ep.pageNumber - 1
                  : ep.pageNumber,
            }))
        : prev.extractedPages;
      return {
        ...prev,
        pages: nextPages,
        extractedPages: nextExtracted,
      };
    });
  };

  const handleAiError = (err: unknown, setter: (msg: string) => void) => {
    if (err instanceof AiClientError) {
      if (err.status === 401) {
        setAccessCodeDraftInput(accessCode);
        setShowAccessCodeModal(true);
      }
      setter(err.userMessage);
      return;
    }
    setter('Có lỗi xảy ra khi xử lý với Groq AI. Dữ liệu của bạn vẫn an toàn.');
  };

  const handleExtractWithAi = async () => {
    if (!draft.consentAccepted || draft.pages.length === 0) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setExtractError(null);
    setIsExtracting(true);
    setExtractProgress({
      completed: 0,
      total: draft.pages.length,
      label: 'Đang chuẩn bị đọc tài liệu...',
    });

    try {
      const result = await extractPagesInBatches({
        pages: draft.pages,
        cache: draft.extractCache,
        provider: selectedProvider,
        accessCode,
        signal: controller.signal,
        onProgress: (completed, total, label) =>
          setExtractProgress({ completed, total, label }),
        onPartialSave: (partialPages, partialCache, stepUsage) => {
          const suggestedFromPartial =
            partialPages.find((p) => p.lessonTitle.trim())?.lessonTitle || '';
          setDraft((prev) => ({
            ...prev,
            extractedPages: partialPages,
            extractCache: partialCache,
            config: {
              ...prev.config,
              quizTitle: prev.config.quizTitle.trim() || suggestedFromPartial,
              selectedPages: partialPages.map((p) => p.pageNumber),
            },
            tokenUsage: mergeTokenUsage(prev.tokenUsage, stepUsage),
          }));
        },
      });

      const suggestedTitle =
        draft.config.quizTitle.trim() ||
        result.extractedPages.find((p) => p.lessonTitle.trim())?.lessonTitle ||
        '';

      setExtractionMetrics(result.metrics);
      setDraft((prev) => ({
        ...prev,
        extractedPages: result.extractedPages,
        extractCache: result.updatedCache,
        config: {
          ...prev.config,
          quizTitle: suggestedTitle,
          selectedPages: result.extractedPages.map((p) => p.pageNumber),
        },
      }));
    } catch (err) {
      handleAiError(err, (msg) => setExtractError(msg));
    } finally {
      setIsExtracting(false);
      setExtractProgress(null);
    }
  };

  const handleUpdateExtractedPage = (
    pageNumber: number,
    updated: ExtractedPageResult
  ) => {
    setDraft((prev) => ({
      ...prev,
      extractedPages: prev.extractedPages.map((p) =>
        p.pageNumber === pageNumber ? updated : p
      ),
    }));
  };

  const handleGenerateQuiz = async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setGenerateError(null);
    setIsGenerating(true);

    try {
      const res = await generateQuestionsFromContent({
        extractedPages: draft.extractedPages,
        config: draft.config,
        accessCode,
        signal: controller.signal,
      });

      setDraft((prev) => ({
        ...prev,
        step: res.questions.length > 0 ? 3 : 2,
        questions:
          res.questions.length > 0 ? res.questions : prev.questions,
        insufficientContentInfo: res.sufficientContent
          ? null
          : {
              sufficient: false,
              reason: res.insufficientReason,
              suggestedMaxQuestions: res.suggestedMaxQuestions,
            },
        tokenUsage: mergeTokenUsage(prev.tokenUsage, res.tokenUsage),
      }));
    } catch (err) {
      handleAiError(err, (msg) => setGenerateError(msg));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRequestRegenerate = async (
    localId: string,
    action: RegenerateAction
  ) => {
    const target = draft.questions.find((q) => q.localId === localId);
    if (!target) return;

    setSaveError(null);
    setRegeneratingId(localId);

    try {
      const otherContents = draft.questions
        .filter((q) => q.localId !== localId)
        .map((q) => q.content);

      const res = await regenerateSingleQuestion({
        extractedPages: draft.extractedPages,
        currentQuestion: target,
        action,
        ageGroup: draft.config.recommendedAge,
        strictness: draft.config.strictness,
        defaultCategory: draft.config.category,
        existingQuestionContents: otherContents,
        accessCode,
      });

      const refreshed: AiGeneratedQuestionDraft = {
        ...res.question,
        localId: target.localId,
        imageUrl: target.imageUrl,
        manuallyEdited: false,
      };

      setDraft((prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q.localId === localId ? refreshed : q
        ),
        tokenUsage: mergeTokenUsage(prev.tokenUsage, res.tokenUsage),
      }));
    } catch (err) {
      handleAiError(err, (msg) => setSaveError(msg));
    } finally {
      setRegeneratingId(null);
    }
  };

  const buildSavePayload = (): {
    metadata: QuizMetadataFormValues;
    questions: QuestionFormValues[];
  } => {
    const dominantDifficulty =
      draft.config.hardCount > draft.config.easyCount
        ? 'Khó'
        : draft.config.mediumCount > draft.config.easyCount
          ? 'Trung bình'
          : 'Dễ';

    const sourceNames = Array.from(
      new Set(draft.pages.map((p) => p.sourceFileName))
    );

    const metadata: QuizMetadataFormValues = {
      title: draft.config.quizTitle.trim() || 'Bộ câu hỏi giáo lý AI',
      description: `Tạo từ sách giáo lý (${sourceNames.join(', ') || 'tài liệu giáo lý'}) • ${draft.questions.length} câu hỏi.`,
      category: draft.config.category,
      coverImage: CUTE_ILLUSTRATIONS.jesusGoodShepherd,
      recommendedAge: draft.config.recommendedAge,
      difficulty: dominantDifficulty,
      aiGeneratedMeta: {
        createdFromAi: true,
        sourceDocumentNames: sourceNames,
        modelUsed: draft.tokenUsage.lastModel,
        generatedAt: new Date().toISOString(),
      },
    };

    const questions: QuestionFormValues[] = draft.questions.map((q) => ({
      content: q.content.trim(),
      imageUrl: q.imageUrl || '',
      optionA: q.optionA.trim(),
      optionB: q.optionB.trim(),
      optionC: q.optionC.trim(),
      optionD: q.optionD.trim(),
      correctAnswer: q.correctAnswer,
      explanation: q.explanation.trim(),
      bibleVerse: q.bibleVerse.trim(),
      difficulty: q.difficulty,
      points: q.points || 10,
      category: q.category || draft.config.category,
      aiSource: {
        sourcePage: q.sourcePage,
        sourceExcerpt: q.sourceExcerpt,
        sourceBlockId: q.sourceBlockId,
        reviewStatus: q.reviewStatus,
        aiGenerated: q.aiGenerated,
        manuallyEdited: q.manuallyEdited,
        evidenceVerified: q.evidenceVerified,
      },
    }));

    return { metadata, questions };
  };

  const handleSaveQuizClick = async () => {
    setSaveError(null);
    setIsSaving(true);
    try {
      const { metadata, questions } = buildSavePayload();
      await onSaveQuiz(metadata, questions);
      await deleteAiDraft();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Không thể lưu bộ câu hỏi vào ngân hàng câu hỏi.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAndPlayClick = async () => {
    setSaveError(null);
    setIsSaving(true);
    try {
      const { metadata, questions } = buildSavePayload();
      await onSaveAndPlay(metadata, questions);
      await deleteAiDraft();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Không thể lưu và bắt đầu trò chơi.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearDraftConfirm = async () => {
    await deleteAiDraft();
    setDraft(createEmptyAiDraft());
    setRestoredDraftBanner(false);
    setConfirmClearDraftOpen(false);
    setUploadErrors([]);
    setExtractError(null);
    setGenerateError(null);
    setSaveError(null);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-slate-900 flex flex-col">
      {/* Clean Sticky Wizard Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBack}
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </Button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Tạo bộ câu hỏi bằng AI từ sách giáo lý</span>
              </h1>
              <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-500">
                <span>
                  {draftSaveStatus === 'saved'
                    ? 'Đã tự lưu bản nháp'
                    : draftSaveStatus === 'error'
                      ? 'Không lưu được bản nháp tự động'
                      : 'Tự động lưu bản nháp'}
                </span>
                {draft.tokenUsage.totalTokens > 0 && (
                  <span>
                    • {draft.tokenUsage.totalTokens.toLocaleString()} tokens (
                    {draft.tokenUsage.callsCount} lượt AI)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAccessCodeDraftInput(accessCode);
                setShowAccessCodeModal(true);
              }}
              title="Cấu hình mã truy cập AI (nếu lớp học yêu cầu)"
              className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Mã AI
            </button>

            {(draft.pages.length > 0 ||
              draft.extractedPages.length > 0 ||
              draft.questions.length > 0) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmClearDraftOpen(true)}
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden sm:inline">Xóa bản nháp</span>
              </Button>
            )}
          </div>
        </div>

        {/* 3-Step Clean Horizontal Progress Bar */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 pb-3 pt-1">
          <ol className="grid grid-cols-3 gap-2">
            {STEPS.map((item) => {
              const isCurrent = draft.step === item.step;
              const isCompleted = draft.step > item.step;
              const canJump =
                item.step === 1 ||
                (item.step === 2 && draft.extractedPages.length > 0) ||
                (item.step === 3 && draft.questions.length > 0);

              return (
                <li key={item.step}>
                  <button
                    type="button"
                    disabled={!canJump || isExtracting || isGenerating}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, step: item.step }))
                    }
                    className={`w-full rounded-xl border px-3 py-2 flex items-center gap-2 text-left transition-colors disabled:opacity-60 ${
                      isCurrent
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : isCompleted
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isCurrent
                          ? 'bg-white text-blue-600'
                          : isCompleted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        item.step
                      )}
                    </span>
                    <span className="text-xs sm:text-sm font-bold truncate">
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-6 space-y-5">
        {restoredDraftBanner && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-blue-900">
              <RotateCcw className="w-4 h-4 text-blue-600" />
              <span>
                Đã khôi phục bản nháp bài soạn AI trước đó để bạn tiếp tục không bị mất dữ liệu.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClearDraftOpen(true)}
              className="font-bold text-blue-700 hover:underline"
            >
              Xóa nháp để tạo mới
            </button>
          </div>
        )}

        {draft.step === 1 && (
          <Step1UploadAndExtract
            pages={draft.pages}
            extractedPages={draft.extractedPages}
            consentAccepted={draft.consentAccepted}
            selectedProvider={selectedProvider}
            isProcessingFiles={isProcessingFiles}
            isExtracting={isExtracting}
            extractProgress={extractProgress}
            extractionMetrics={extractionMetrics}
            uploadErrors={uploadErrors}
            extractError={extractError}
            onConsentChange={(accepted) =>
              setDraft((prev) => ({ ...prev, consentAccepted: accepted }))
            }
            onProviderChange={setSelectedProvider}
            onOpenCompareModal={() => setShowCompareModal(true)}
            onFilesSelected={handleFilesSelected}
            onReorderPages={handleReorderPages}
            onRotatePage={handleRotatePage}
            onRemovePage={handleRemovePage}
            onExtractWithAi={handleExtractWithAi}
            onUpdateExtractedPage={handleUpdateExtractedPage}
            onProceedToStep2={() =>
              setDraft((prev) => ({ ...prev, step: 2 }))
            }
          />
        )}

        {draft.step === 2 && (
          <Step2QuizConfig
            config={draft.config}
            extractedPages={draft.extractedPages}
            categories={categories}
            isGenerating={isGenerating}
            generateError={generateError}
            insufficientContentInfo={draft.insufficientContentInfo}
            onChangeConfig={(nextConfig: AiQuizConfig) =>
              setDraft((prev) => ({
                ...prev,
                config: nextConfig,
                insufficientContentInfo: null,
              }))
            }
            onAddCustomCategory={onAddCustomCategory}
            onBackToStep1={() => setDraft((prev) => ({ ...prev, step: 1 }))}
            onGenerateQuiz={handleGenerateQuiz}
          />
        )}

        {draft.step === 3 && (
          <Step3ReviewAndSave
            config={draft.config}
            questions={draft.questions}
            extractedPages={draft.extractedPages}
            uploadedPages={draft.pages}
            regeneratingId={regeneratingId}
            isSaving={isSaving}
            saveError={saveError}
            onChangeQuestions={(nextQuestions) =>
              setDraft((prev) => ({ ...prev, questions: nextQuestions }))
            }
            onRequestRegenerate={(localId, action) =>
              handleRequestRegenerate(localId, action)
            }
            onBackToStep2={() => setDraft((prev) => ({ ...prev, step: 2 }))}
            onSaveQuiz={handleSaveQuizClick}
            onSaveAndPlay={handleSaveAndPlayClick}
          />
        )}
      </main>

      <OcrComparisonModal
        open={showCompareModal}
        pages={draft.pages}
        accessCode={accessCode}
        onClose={() => setShowCompareModal(false)}
        onAdoptResult={(adoptedProvider, pageResult) => {
          setSelectedProvider(adoptedProvider);
          setDraft((prev) => {
            const others = prev.extractedPages.filter(
              (ep) => ep.pageNumber !== pageResult.pageNumber
            );
            const merged = [...others, pageResult].sort(
              (a, b) => a.pageNumber - b.pageNumber
            );
            const matchedSrc = prev.pages.find(
              (p) => p.pageNumber === pageResult.pageNumber
            );
            const nextCache = matchedSrc
              ? {
                  ...prev.extractCache,
                  [`${adoptedProvider}:${matchedSrc.contentHash}`]: pageResult,
                }
              : prev.extractCache;
            return {
              ...prev,
              extractedPages: merged,
              extractCache: nextCache,
            };
          });
        }}
      />

      {/* Access Code Modal */}
      {showAccessCodeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">
                Mã truy cập AI của giáo lý viên
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Nếu giáo xứ cài đặt mã bảo vệ cho API Groq, hãy nhập mã truy cập
              tại đây (chỉ lưu tạm trong phiên trình duyệt này).
            </p>
            <input
              type="password"
              value={accessCodeDraftInput}
              onChange={(e) => setAccessCodeDraftInput(e.target.value)}
              placeholder="Nhập mã truy cập AI..."
              className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAccessCodeModal(false)}
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  setAccessCode(accessCodeDraftInput.trim());
                  setStoredAccessCode(accessCodeDraftInput);
                  setShowAccessCodeModal(false);
                }}
              >
                Lưu mã tạm
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Draft & Source Docs Modal */}
      {confirmClearDraftOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Xóa bản nháp & tài liệu nguồn?
              </h3>
              <Badge variant="danger">Không hoàn tác</Badge>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Toàn bộ ảnh trang sách đang tải, nội dung trích xuất và câu hỏi
              nháp AI chưa lưu sẽ bị xóa khỏi bộ nhớ tạm. Các bộ câu hỏi đã lưu
              trước đó không bị ảnh hưởng.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmClearDraftOpen(false)}
              >
                Giữ lại
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={handleClearDraftConfirm}
              >
                Xóa bản nháp
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
