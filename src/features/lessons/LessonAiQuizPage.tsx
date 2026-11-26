import React, { useMemo, useState } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Lesson } from '@/types/lesson';
import {
  AiGeneratedQuestionDraft,
  AiQuizConfig,
  DEFAULT_AI_QUIZ_CONFIG,
  ExtractedPageResult,
  RegenerateAction,
} from '@/types/aiQuiz';
import { QuestionFormValues, QuizMetadataFormValues } from '@/utils/validation';
import {
  computeDefaultDistribution,
  validateAiDraftQuestion,
} from '@/features/ai-quiz-generator/aiQuizValidation';
import {
  AiClientError,
  generateAiIllustrations,
  generateQuestionsFromContent,
  getStoredAccessCode,
  regenerateSingleQuestion,
  RemainingBatchQuota,
  setStoredAccessCode,
} from '@/features/ai-quiz-generator/aiQuizApiClient';
import { Step3ReviewAndSave } from '@/features/ai-quiz-generator/Step3ReviewAndSave';
import { Button } from '@/components/ui/button';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';

interface Props {
  lessons: Lesson[];
  onBack: () => void;
  onSave: (
    metadata: QuizMetadataFormValues,
    questions: QuestionFormValues[],
    play: boolean
  ) => Promise<void>;
}

function formatLessonLabel(num: string): string {
  const trimmed = num.trim();
  return /^bài\s/i.test(trimmed) ? trimmed : `Bài ${trimmed}`;
}

export function lessonPages(lessons: Lesson[]): ExtractedPageResult[] {
  return lessons.map((lesson, index) => {
    const pageNumber = index + 1;
    const content = [
      [
        'scripture',
        'Lời Chúa',
        `${lesson.scripture}\n${lesson.scriptureReference}`,
      ],
      ...lesson.keyPoints.map((point, i) => [
        `key-${i}`,
        `Ý chính ${i + 1}`,
        point,
      ]),
      ...lesson.qa.map((item, i) => [
        `qa-${i}`,
        `Hỏi đáp ${item.number}`,
        `H. ${item.question}\nT. ${item.answer}`,
      ]),
      ['poem', 'Thơ', lesson.poem],
      ['prayer', 'Cầu nguyện', lesson.prayer],
      ['practice', 'Thực hành', lesson.practice],
    ];
    return {
      pageNumber,
      lessonTitle: `${formatLessonLabel(lesson.number)}: ${lesson.title}`.slice(
        0,
        200
      ),
      mainSummary: '',
      blocks: content
        .filter(([, , text]) => text?.trim())
        .map(([, label, text], blockIndex) => ({
          id: `l${pageNumber}-b${blockIndex}`,
          pageNumber,
          kind: 'paragraph' as const,
          text: `${label}: ${text}`,
          needsReview: false,
        })),
      keyPoints: [],
      catechismTerms: [],
      quotes: [],
      uncertainSegments: [],
      hasUnreadableParts: false,
    };
  });
}

export const LessonAiQuizPage: React.FC<Props> = ({
  lessons,
  onBack,
  onSave,
}) => {
  const draftKey = useMemo(
    () => `lesson-ai-draft-v1:${lessons.map((lesson) => lesson.id).sort().join(',')}`,
    [lessons]
  );
  const sourceVersion = useMemo(
    () =>
      lessons
        .map((lesson) => `${lesson.id}:${lesson.updatedAt}`)
        .sort()
        .join(','),
    [lessons]
  );
  const [config, setConfig] = useState<AiQuizConfig>({
    ...DEFAULT_AI_QUIZ_CONFIG,
    quizTitle: `Đố vui ${lessons.map((l) => formatLessonLabel(l.number)).join(', ')}`,
  });
  const [questions, setQuestions] = useState<AiGeneratedQuestionDraft[]>([]);
  const [pendingQuota, setPendingQuota] = useState<RemainingBatchQuota | null>(
    null
  );
  const [stage, setStage] = useState<'config' | 'review'>('config');
  const [busy, setBusy] = useState(false);
  const [generatingImageId, setGeneratingImageId] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [accessCode, setAccessCode] = useState(getStoredAccessCode());
  const [draftReady, setDraftReady] = useState(false);
  const pages = useMemo(() => lessonPages(lessons), [lessons]);
  const totalChars = pages.reduce(
    (sum, page) => sum + page.blocks.reduce((n, block) => n + block.text.length, 0),
    0
  );

  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || 'null');
      if (
        saved?.sourceVersion === sourceVersion &&
        saved.config &&
        Array.isArray(saved.questions)
      ) {
        setConfig(saved.config);
        setQuestions(saved.questions);
        if (saved.pendingQuota) setPendingQuota(saved.pendingQuota);
        setStage(
          saved.stage === 'review' && saved.questions.length
            ? 'review'
            : 'config'
        );
      }
    } catch {
      /* invalid local draft */
    }
    setDraftReady(true);
  }, [draftKey, sourceVersion]);

  React.useEffect(() => {
    if (!draftReady) return;
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ sourceVersion, config, questions, pendingQuota, stage })
      );
    } catch {
      setError(
        'Không thể lưu bản nháp câu hỏi trên trình duyệt. Vui lòng kiểm tra dung lượng lưu trữ.'
      );
    }
  }, [draftReady, draftKey, sourceVersion, config, questions, pendingQuota, stage]);

  const sortByDifficultyPref = (items: AiGeneratedQuestionDraft[]) => {
    const copy = [...items];
    if (config.difficultyOrder === 'easy_to_hard') {
      const rank = { Dễ: 0, 'Trung bình': 1, Khó: 2 };
      copy.sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
    } else copy.sort(() => Math.random() - 0.5);
    return copy;
  };

  const generate = async (retryRemainingOnly: boolean = false) => {
    setError('');
    if (!config.quizTitle.trim()) {
      setError('Vui lòng nhập tên bộ câu hỏi.');
      return;
    }
    if (
      pages.length > 30 ||
      pages.some(
        (page) =>
          page.blocks.length > 60 ||
          page.blocks.some((block) => block.text.length > 4000)
      ) ||
      totalChars > 60_000
    ) {
      setError(
        'Nguồn vượt giới hạn 30 bài, 60 đoạn mỗi bài, 4.000 ký tự mỗi đoạn hoặc 60.000 ký tự tổng. Vui lòng chọn ít bài hơn hoặc chia đoạn dài.'
      );
      return;
    }
    if (
      config.totalQuestions < 1 ||
      config.totalQuestions > 30 ||
      config.easyCount + config.mediumCount + config.hardCount !==
        config.totalQuestions
    ) {
      setError('Tổng số câu theo độ khó phải bằng số câu yêu cầu (1–30).');
      return;
    }
    if (totalChars < 100) {
      setError(
        `Nội dung bài học chưa đủ để tạo ${config.totalQuestions} câu hỏi không trùng ý.`
      );
      return;
    }
    setBusy(true);
    try {
      const useRetryBatch =
        retryRemainingOnly && pendingQuota && questions.length > 0;
      const result = await generateQuestionsFromContent({
        extractedPages: pages,
        config: { ...config, strictness: 'strict_book' },
        accessCode,
        ...(useRetryBatch
          ? { existingQuestions: questions, quotaOverride: pendingQuota }
          : {}),
      });
      if (result.questions.length > 0) {
        setQuestions(sortByDifficultyPref(result.questions));
      }
      setPendingQuota(null);
      if (
        !result.sufficientContent ||
        result.questions.length !== config.totalQuestions
      ) {
        if (result.questions.length > 0) {
          setStage('review');
        }
        throw new Error(
          result.insufficientReason ||
            `Nội dung bài học chưa đủ để tạo ${config.totalQuestions} câu hỏi không trùng ý.`
        );
      }
      setStage('review');
    } catch (e) {
      if (
        e instanceof AiClientError &&
        e.partialQuestions &&
        e.partialQuestions.length > 0
      ) {
        setQuestions(sortByDifficultyPref(e.partialQuestions));
        setPendingQuota(e.remainingQuota ?? null);
        setStage('review');
      }
      setError(e instanceof Error ? e.message : 'Không thể tạo câu hỏi.');
    } finally {
      setBusy(false);
    }
  };

  const generateQuestionImage = async (localId: string) => {
    const target = questions.find((q) => q.localId === localId);
    if (!target || generatingImageId) return;
    setGeneratingImageId(localId);
    setError('');
    try {
      const imgs = await generateAiIllustrations({
        items: [
          {
            id: target.localId,
            title: target.content.slice(0, 140) || config.quizTitle,
            content: target.explanation || target.sourceExcerpt || '',
            style: 'bright',
          },
        ],
        accessCode,
      });
      const url = imgs[0]?.imageDataUrl;
      if (url) {
        setQuestions((items) =>
          items.map((q) =>
            q.localId === localId
              ? { ...q, imageUrl: url, manuallyEdited: true }
              : q
          )
        );
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Không thể tạo ảnh minh họa AI.'
      );
    } finally {
      setGeneratingImageId(null);
    }
  };

  const regenerate = async (id: string, action: RegenerateAction) => {
    const currentQuestion = questions.find((q) => q.localId === id);
    if (!currentQuestion) return;
    setRegenerating(id);
    try {
      const result = await regenerateSingleQuestion({
        extractedPages: pages,
        currentQuestion,
        action,
        ageGroup: config.recommendedAge,
        strictness: 'strict_book',
        defaultCategory: config.category,
        existingQuestionContents: questions
          .filter((q) => q.localId !== id)
          .map((q) => q.content),
        accessCode,
      });
      setQuestions((items) =>
        items.map((q) =>
          q.localId === id ? { ...result.question, localId: id } : q
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể tạo lại câu hỏi.');
    } finally {
      setRegenerating(null);
    }
  };

  const save = async (play: boolean) => {
    setError('');
    if (
      !questions.length ||
      questions.some((q) => !validateAiDraftQuestion(q).valid)
    ) {
      setError('Vui lòng kiểm tra nội dung các câu hỏi.');
      return;
    }
    if (
      questions.some(
        (q) =>
          q.aiGenerated &&
          !pages.some(
            (page) =>
              page.pageNumber === q.sourcePage &&
              page.blocks.some((block) => block.id === q.sourceBlockId)
          )
      )
    ) {
      setError('Có câu hỏi chưa có tham chiếu nguồn hợp lệ.');
      return;
    }
    if (
      questions.some(
        (q) =>
          q.aiGenerated &&
          !q.evidenceVerified &&
          q.reviewStatus !== 'verified'
      )
    ) {
      setError(
        'Vui lòng kiểm tra nguồn và duyệt từng câu hỏi AI trước khi lưu.'
      );
      return;
    }
    setSaving(true);
    try {
      const metadata: QuizMetadataFormValues = {
        title: config.quizTitle.trim(),
        description: `Từ ${lessons.map((l) => `Bài ${l.number}`).join(', ')}`,
        category: config.category,
        coverImage: CUTE_ILLUSTRATIONS.jesusGoodShepherd,
        recommendedAge: config.recommendedAge,
        difficulty: 'Dễ',
        aiGeneratedMeta: {
          createdFromAi: true,
          sourceDocumentNames: lessons.map(
            (l) => `Bài ${l.number}: ${l.title}`
          ),
          generatedAt: new Date().toISOString(),
        },
      };
      const payload: QuestionFormValues[] = questions.map((q) => ({
        content: q.content,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        difficulty: q.difficulty,
        imageUrl: q.imageUrl,
        bibleVerse: q.bibleVerse,
        points: q.points,
        category: q.category,
        aiSource: {
          sourcePage: q.sourcePage,
          sourceBlockId: q.sourceBlockId,
          sourceExcerpt: q.sourceExcerpt,
          reviewStatus: q.reviewStatus,
          aiGenerated: q.aiGenerated,
          manuallyEdited: q.manuallyEdited,
          evidenceVerified: q.evidenceVerified,
          lessonNumber: Number(lessons[q.sourcePage - 1]?.number) || undefined,
        },
      }));
      await onSave(metadata, payload, play);
      localStorage.removeItem(draftKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể lưu bộ câu hỏi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9EE] text-[#3D2C1E]">
      <main className="mx-auto max-w-5xl space-y-5 px-4 sm:px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            Thư viện bài học
          </Button>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span
              className={`rounded-full px-3 py-1 border ${
                stage === 'config'
                  ? 'bg-[#5B4636] text-[#FFF9EE] border-[#5B4636]'
                  : 'bg-[#F5E9D5] text-[#5B4636] border-[#DFCCB2]'
              }`}
            >
              1. Chọn số câu & độ khó
            </span>
            <span
              className={`rounded-full px-3 py-1 border ${
                stage === 'review'
                  ? 'bg-[#5B4636] text-[#FFF9EE] border-[#5B4636]'
                  : 'bg-[#F5E9D5] text-[#5B4636] border-[#DFCCB2]'
              }`}
            >
              2. Duyệt & Lưu
            </span>
          </div>
        </div>

        {/* Source Header */}
        <div className="sb-card p-5">
          <h1 className="sb-h1">Tạo câu hỏi từ bài học</h1>
          <p className="mt-1 text-sm text-[#7A6352]">
            {lessons
              .map((l) => `${formatLessonLabel(l.number)}: ${l.title}`)
              .join(' · ')}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3.5 text-sm font-medium text-[#7A222E]"
          >
            <span>{error}</span>
            {pendingQuota && questions.length > 0 && (
              <button
                type="button"
                data-testid="retry-failed-batch-btn"
                disabled={busy}
                className="rounded-lg bg-[#A63434] px-3 py-1.5 text-xs font-semibold text-[#FFF9EE] hover:bg-[#8C2929] disabled:opacity-50"
                onClick={() => void generate(true)}
              >
                {busy
                  ? 'Đang thử lại…'
                  : `Thử lại phần còn thiếu (${pendingQuota.totalQuestions} câu)`}
              </button>
            )}
          </div>
        )}

        {stage === 'config' ? (
          <div className="sb-card p-5 sm:p-6 space-y-5">
            <h2 className="sb-h2">Thiết lập câu hỏi</h2>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <label className="sm:col-span-8 block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                <span>Tên bộ câu hỏi</span>
                <input
                  className="sb-input"
                  value={config.quizTitle}
                  onChange={(e) =>
                    setConfig({ ...config, quizTitle: e.target.value })
                  }
                />
              </label>

              <label className="sm:col-span-4 block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                <span>Số câu hỏi</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="sb-input"
                  value={config.totalQuestions}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setConfig({
                      ...config,
                      totalQuestions: n,
                      ...computeDefaultDistribution(n),
                    });
                  }}
                />
              </label>
            </div>

            <div>
              <p className="text-sm font-semibold text-[#4A382B] mb-2">
                Phân bổ độ khó
              </p>
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ['easyCount', 'Dễ'],
                    ['mediumCount', 'Trung bình'],
                    ['hardCount', 'Khó'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE]/80 p-3 text-xs sm:text-sm font-semibold text-[#5B4636]"
                  >
                    <span>{label}</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      className="sb-input mt-1.5"
                      value={config[key]}
                      onChange={(e) =>
                        setConfig({ ...config, [key]: Number(e.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                <span>Thứ tự câu hỏi</span>
                <select
                  className="sb-input"
                  value={config.difficultyOrder}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      difficultyOrder: e.target
                        .value as AiQuizConfig['difficultyOrder'],
                    })
                  }
                >
                  <option value="easy_to_hard">Dễ đến khó</option>
                  <option value="mixed">Trộn ngẫu nhiên</option>
                </select>
              </label>

              <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                <span>Mã truy cập AI (nếu có)</span>
                <input
                  type="password"
                  className="sb-input"
                  placeholder="Nhập mã nếu được cấp..."
                  value={accessCode}
                  onChange={(e) => {
                    setAccessCode(e.target.value);
                    setStoredAccessCode(e.target.value);
                  }}
                />
              </label>
            </div>

            <details className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE]/70 p-3.5 text-sm">
              <summary className="cursor-pointer font-semibold text-[#5B4636]">
                Tùy chọn thêm & Xem nội dung nguồn bài học
              </summary>
              <div className="mt-3 space-y-3">
                <label className="block space-y-1 text-sm font-semibold text-[#4A382B]">
                  <span>Chủ đề trọng tâm (không bắt buộc)</span>
                  <input
                    className="sb-input"
                    placeholder="Ví dụ: Ý nghĩa tên thánh rửa tội..."
                    value={config.focusTopic}
                    onChange={(e) =>
                      setConfig({ ...config, focusTopic: e.target.value })
                    }
                  />
                </label>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {pages.map((page) => (
                    <section
                      key={page.pageNumber}
                      className="rounded-xl bg-[#FFFCF7] border border-[#EFE3D2] p-3"
                    >
                      <h3 className="font-semibold text-[#3D2C1E]">
                        {page.lessonTitle}
                      </h3>
                      {page.blocks.map((block) => (
                        <p
                          key={block.id}
                          className="mt-1.5 whitespace-pre-wrap text-xs text-[#5B4636]"
                        >
                          {block.text}
                        </p>
                      ))}
                    </section>
                  ))}
                </div>
              </div>
            </details>

            {busy && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-[#96C6DA] bg-[#B9DDEB]/40 p-3.5 text-sm font-semibold text-[#234354]"
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  AI đang đọc bài học và soạn {config.totalQuestions} câu hỏi ABCD phù hợp cho các em…
                </span>
              </div>
            )}

            <div className="pt-1">
              <Button
                type="button"
                variant="default"
                size="lg"
                disabled={busy}
                onClick={() => void generate()}
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#F5DE9B]" />
                )}
                {busy ? 'Đang tạo…' : 'Tạo câu hỏi bằng AI'}
              </Button>
            </div>
          </div>
        ) : (
          <Step3ReviewAndSave
            config={config}
            questions={questions}
            extractedPages={pages}
            uploadedPages={[]}
            regeneratingId={regenerating}
            generatingImageId={generatingImageId}
            isSaving={saving}
            saveError={error || null}
            onChangeQuestions={setQuestions}
            onRequestRegenerate={regenerate}
            onRequestGenerateImage={generateQuestionImage}
            onBackToStep2={() => setStage('config')}
            onSaveQuiz={() => void save(false)}
            onSaveAndPlay={() => void save(true)}
          />
        )}
      </main>
    </div>
  );
};
