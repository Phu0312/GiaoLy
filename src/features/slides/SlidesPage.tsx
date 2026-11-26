import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { Lesson } from '@/types/lesson';
import {
  LessonSlide,
  SlideDeck,
  SlideLayoutId,
  SlideTemplateId,
} from '@/types/slides';
import {
  inferSlideLayout,
  resolveSlideTemplate,
  SLIDE_LAYOUT_IDS,
  SLIDE_LAYOUT_LABELS,
  SLIDE_TEMPLATE_LIST,
  SLIDE_TEMPLATES,
  SlideTemplateSpec,
  splitKeyPoints,
  splitQaBody,
} from './slideTemplates';
import { buildPptxBlob, downloadPptx } from '@/services/pptxService';
import { reviewSlide } from './slideReview';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  generateAiIllustrations,
  getOrCreateClientSessionId,
  getStoredAccessCode,
  setStoredAccessCode,
} from '@/features/ai-quiz-generator/aiQuizApiClient';

function formatLessonLabel(num: string): string {
  const trimmed = num.trim();
  return /^bài\s/i.test(trimmed) ? trimmed : `Bài ${trimmed}`;
}

export function slideSource(lesson: Lesson): string {
  return [
    `${formatLessonLabel(lesson.number)}: ${lesson.title}`,
    lesson.scripture &&
      `Lời Chúa: ${lesson.scripture} ${lesson.scriptureReference}`,
    ...lesson.keyPoints.map((point) => `Ý chính: ${point}`),
    ...lesson.qa.map((qa) => `${qa.number}. H. ${qa.question}\nT. ${qa.answer}`),
    lesson.poem && `Thơ: ${lesson.poem}`,
    lesson.prayer && `Cầu nguyện: ${lesson.prayer}`,
    lesson.practice && `Thực hành: ${lesson.practice}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function requestSlides(
  payload: unknown,
  accessCode: string
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch('/api/ai/slides', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-ai-access-code': accessCode,
      'x-client-session-id': getOrCreateClientSessionId(),
    },
    body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Không kết nối được máy chủ AI. Hãy kiểm tra máy chủ ứng dụng và kết nối mạng, rồi thử lại.');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof body.error === 'string' ? body.error : `Không thể tạo slide (HTTP ${response.status}).`
    );
  }
  if (!Array.isArray(body.outline) && !Array.isArray(body.slides)) {
    throw new Error('Máy chủ AI trả dữ liệu không hợp lệ. Hãy tải lại trang và thử lại.');
  }
  return body;
}

/**
 * 16:9 WYSIWYG Slide Preview Canvas matching the exported PPTX template & layout.
 */
const SlideCanvasPreview: React.FC<{
  slide: LessonSlide;
  index: number;
  total: number;
  spec: SlideTemplateSpec;
  deckTitle: string;
}> = ({ slide, index, total, spec, deckTitle }) => {
  const layout = inferSlideLayout(slide, index, total);
  const badgeLabel = slide.activityKind
    ? { warmup: 'Khởi động', discussion: 'Thảo luận', review: 'Ôn tập' }[slide.activityKind]
    : SLIDE_LAYOUT_LABELS[layout].label;
  const hasImage = Boolean(slide.imageDataUrl && !slide.imageDisabled);
  const qa = layout === 'qa' ? splitQaBody(slide.title, slide.body) : null;
  const keyPts = layout === 'key-points' ? splitKeyPoints(slide.body) : [];

  return (
    <div
      style={{
        backgroundColor: `#${spec.bgHex}`,
        color: `#${spec.bodyHex}`,
      }}
      className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#DECAB0] shadow-storybook select-none flex flex-col justify-between p-[4.5%]"
    >
      {/* Template-Specific Decorative Frame */}
      {spec.id === 'little-angel' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[6%]"
            style={{ backgroundColor: '#DCEFF8' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[5%] top-[2.5%] flex items-center gap-1.5"
          >
            <span className="h-3 w-3 rounded-full bg-[#F5DE9B] border border-[#C7A46A]" />
            <span className="h-5 w-14 rounded-full bg-white/95 shadow-sm" />
          </div>
        </>
      )}

      {spec.id === 'bible-storybook' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2.8%] rounded-xl border-2"
            style={{
              backgroundColor: `#${spec.surfaceHex}`,
              borderColor: `#${spec.borderHex}`,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3.6%] rounded-lg border border-[#E5D2B5]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[6.5%] top-[2.8%] h-[10%] w-[2.4%] rounded-b bg-[#A84448]"
          />
        </>
      )}

      {spec.id === 'advent' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3.4%]"
            style={{ backgroundColor: '#5E4382' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[5%] top-[5%] flex items-end gap-1"
          >
            {['#7D5BA6', '#7D5BA6', '#DFA2B0', '#7D5BA6'].map((candle, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="h-2 w-1.5 rounded-full bg-[#F2C94C]" />
                <span
                  className="h-4 w-2 rounded-sm"
                  style={{ backgroundColor: candle }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {spec.id === 'easter' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2.8%]"
            style={{ backgroundColor: '#F5DE9B' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[2.8%] h-[1.2%]"
            style={{ backgroundColor: '#C7D9B7' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[4.5%] top-[5%] h-10 w-10 rounded-full bg-[#FDF1C8] border border-[#F5DE9B]"
          />
        </>
      )}

      {!['little-angel', 'bible-storybook', 'advent', 'easter'].includes(spec.id) && (
        <>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.8%]" style={{ backgroundColor: `#${spec.accentHex}` }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[2.8%] h-[1.2%]" style={{ backgroundColor: `#${spec.accentSoftHex}` }} />
          <div aria-hidden="true" className="pointer-events-none absolute right-[7%] top-[5%] h-7 w-7 rounded-full border" style={{ backgroundColor: `#${spec.accentSoftHex}`, borderColor: `#${spec.borderHex}` }} />
        </>
      )}

      {/* Slide Content Body */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between pt-1">
        {/* Layout Badge + Heading */}
        {layout === 'title' ? (
          <div
            className={`flex-1 min-h-0 grid gap-4 items-center ${
              hasImage ? 'grid-cols-12' : 'grid-cols-1 text-center'
            }`}
          >
            <div
              className={
                hasImage
                  ? 'col-span-7 space-y-2.5'
                  : 'mx-auto max-w-[85%] rounded-2xl border p-5 space-y-2.5'
              }
              style={
                !hasImage
                  ? {
                      backgroundColor: `#${spec.secondarySurfaceHex}`,
                      borderColor: `#${spec.borderHex}`,
                    }
                  : undefined
              }
            >
              <span
                style={{
                  backgroundColor: `#${spec.accentHex}`,
                  color: `#${spec.badgeTextHex}`,
                }}
                className="inline-block rounded-full px-2.5 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider"
              >
                {badgeLabel}
              </span>
              <h3
                style={{ color: `#${spec.headingHex}` }}
                className="font-serif text-[clamp(1.1rem,2.5vw,2rem)] font-bold leading-tight"
              >
                {slide.title}
              </h3>
              <div
                style={{
                  backgroundColor: hasImage
                    ? `#${spec.secondarySurfaceHex}`
                    : 'transparent',
                  borderColor: `#${spec.borderHex}`,
                }}
                className={
                  hasImage ? 'rounded-xl border p-3 text-xs sm:text-sm' : 'text-xs sm:text-base'
                }
              >
                <p className="whitespace-pre-wrap leading-relaxed line-clamp-4">
                  {slide.body}
                </p>
              </div>
            </div>

            {hasImage && (
              <div className="col-span-5 h-full min-h-0 flex items-center justify-center">
                <img
                  src={slide.imageDataUrl}
                  alt="Minh họa slide"
                  className="max-h-full max-w-full rounded-xl object-contain"
                />
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="shrink-0 space-y-1 mb-2">
              <span
                style={{
                  backgroundColor: `#${spec.accentHex}`,
                  color: `#${spec.badgeTextHex}`,
                }}
                className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              >
                {badgeLabel}
              </span>
              <h3
                style={{ color: `#${spec.headingHex}` }}
                className="font-serif text-[clamp(0.95rem,2vw,1.55rem)] font-bold leading-snug truncate"
              >
                {slide.title}
              </h3>
            </div>

            {/* Layout-Specific Body */}
            <div className="flex-1 min-h-0 flex gap-4 items-stretch overflow-hidden">
              {layout === 'scripture' && (
                <>
                  <div
                    style={{
                      backgroundColor: `#${spec.secondarySurfaceHex}`,
                      borderColor: `#${spec.accentHex}`,
                    }}
                    className="flex-1 rounded-xl border-2 p-3.5 flex items-center justify-center overflow-hidden"
                  >
                    <p
                      style={{ color: `#${spec.headingHex}` }}
                      className="font-serif italic text-[clamp(0.8rem,1.55vw,1.25rem)] leading-relaxed text-center line-clamp-5"
                    >
                      &ldquo;{slide.body.replace(/^[“"]+|[”"]+$/g, '')}&rdquo;
                    </p>
                  </div>
                  {hasImage && (
                    <img
                      src={slide.imageDataUrl}
                      alt="Minh họa"
                      className="w-[34%] h-full object-contain rounded-xl shrink-0"
                    />
                  )}
                </>
              )}

              {layout === 'qa' && qa && (
                <>
                  <div className="flex-1 flex flex-col gap-2 min-h-0 overflow-hidden">
                    <div className="rounded-xl border border-[#96C6DA] bg-[#EAF4FA] px-3 py-2 text-[#1E3A4C]">
                      <p className="text-[clamp(0.75rem,1.35vw,1.05rem)] font-bold line-clamp-2">
                        H. {qa.question}
                      </p>
                    </div>
                    <div className="flex-1 rounded-xl border border-[#9FB98B] bg-[#EEF6E8] px-3 py-2 text-[#223B1E] flex items-center overflow-hidden">
                      <p className="text-[clamp(0.75rem,1.35vw,1.05rem)] leading-snug line-clamp-4 whitespace-pre-wrap">
                        <strong>T.</strong> {qa.answer}
                      </p>
                    </div>
                  </div>
                  {hasImage && (
                    <img
                      src={slide.imageDataUrl}
                      alt="Minh họa"
                      className="w-[34%] h-full object-contain rounded-xl shrink-0"
                    />
                  )}
                </>
              )}

              {layout === 'illustration' && (
                <>
                  {hasImage && (
                    <img
                      src={slide.imageDataUrl}
                      alt="Minh họa"
                      className="w-[54%] h-full object-contain rounded-xl shrink-0"
                    />
                  )}
                  <div
                    style={{
                      backgroundColor: `#${spec.secondarySurfaceHex}`,
                      borderColor: `#${spec.borderHex}`,
                    }}
                    className="flex-1 rounded-xl border p-3.5 flex items-center overflow-hidden"
                  >
                    <p className="whitespace-pre-wrap text-[clamp(0.78rem,1.4vw,1.12rem)] leading-relaxed line-clamp-6">
                      {slide.body}
                    </p>
                  </div>
                </>
              )}

              {layout === 'summary' && (
                <>
                  <div className="flex-1 rounded-xl border-2 border-[#DFC06B] bg-[#FBF2D6] p-3.5 flex flex-col justify-center overflow-hidden">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A5A19] mb-1">
                      Quyết tâm sống đạo mỗi ngày
                    </span>
                    <p
                      style={{ color: `#${spec.headingHex}` }}
                      className="font-semibold text-[clamp(0.8rem,1.5vw,1.2rem)] leading-relaxed whitespace-pre-wrap line-clamp-4"
                    >
                      {slide.body}
                    </p>
                  </div>
                  {hasImage && (
                    <img
                      src={slide.imageDataUrl}
                      alt="Minh họa"
                      className="w-[34%] h-full object-contain rounded-xl shrink-0"
                    />
                  )}
                </>
              )}

              {layout === 'key-points' && (
                <>
                  <div
                    style={{
                      backgroundColor: `#${spec.secondarySurfaceHex}`,
                      borderColor: `#${spec.borderHex}`,
                    }}
                    className="flex-1 rounded-xl border p-3.5 flex items-center overflow-hidden"
                  >
                    {keyPts.length > 1 ? (
                      <ol className="list-decimal list-inside space-y-1.5 text-[clamp(0.78rem,1.45vw,1.15rem)] leading-snug">
                        {keyPts.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ol>
                    ) : (
                      <p className="whitespace-pre-wrap text-[clamp(0.8rem,1.5vw,1.2rem)] leading-relaxed line-clamp-5">
                        {slide.body}
                      </p>
                    )}
                  </div>
                  {hasImage && (
                    <img
                      src={slide.imageDataUrl}
                      alt="Minh họa"
                      className="w-[35%] h-full object-contain rounded-xl shrink-0"
                    />
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div
        style={{ color: `#${spec.mutedHex}` }}
        className="relative z-10 mt-2 flex items-center justify-between text-[10px] sm:text-xs font-medium shrink-0"
      >
        <span className="truncate max-w-[75%]">{deckTitle}</span>
        <span className="font-bold">
          {index + 1}/{total}
        </span>
      </div>
    </div>
  );
};

interface Props {
  initialLessons: Lesson[];
  onBack: () => void;
}

export const SlidesPage: React.FC<Props> = ({ initialLessons, onBack }) => {
  const [decks, setDecks] = useState<SlideDeck[]>([]);
  const [deck, setDeck] = useState<SlideDeck | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons);
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);
  const [quickSelectedLessonIds, setQuickSelectedLessonIds] = useState<
    string[]
  >([]);
  const [stage, setStage] = useState<
    'list' | 'config' | 'outline' | 'slides' | 'preview'
  >('list');
  const [activeSlide, setActiveSlide] = useState(0);
  const [accessCode, setAccessCode] = useState(getStoredAccessCode());
  const [imageBusy, setImageBusy] = useState(false);
  const [imageProgress, setImageProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>(
    'saved'
  );
  const [error, setError] = useState('');
  const initialized = useRef(false);
  const saveSeq = useRef(0);
  const deckRef = useRef<SlideDeck | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const uploadImgRef = useRef<HTMLInputElement>(null);

  const flushSave = async () => {
    const snapshot = deckRef.current;
    if (!snapshot || !initialized.current) return;
    const seq = saveSeq.current;
    setSaveStatus('saving');
    const job = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        await db.slideDecks.put({
          ...snapshot,
          updatedAt: new Date().toISOString(),
        });
        if (seq === saveSeq.current) {
          setSaveStatus('saved');
          await refresh();
        }
      });
    saveQueue.current = job;
    try {
      await job;
    } catch (e) {
      setSaveStatus('error');
      setError(e instanceof Error ? e.message : 'Không lưu được bản nháp.');
      throw e;
    }
  };

  const refresh = async () => {
    const [savedDecks, storedLessons] = await Promise.all([
      db.slideDecks.toArray(),
      db.lessons.toArray(),
    ]);
    setDecks(
      savedDecks.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
    setAllLessons(
      storedLessons.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  };

  useEffect(() => {
    void refresh().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!deck || !initialized.current) return;
    deckRef.current = deck;
    ++saveSeq.current;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      void flushSave().catch(() => undefined);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [deck]);

  useEffect(() => {
    if (saveStatus === 'saved') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveStatus]);

  const sources = useMemo(
    () =>
      lessons.map((lesson) => ({
        id: lesson.id,
        title: `${formatLessonLabel(lesson.number)}: ${lesson.title}`,
        text: slideSource(lesson),
      })),
    [lessons]
  );
  const sourceChanged = Boolean(
    deck &&
      lessons.some((lesson) => deck.sourceVersions[lesson.id] !== lesson.updatedAt)
  );

  const createDeckFromLessons = async (chosenLessons: Lesson[]) => {
    if (!chosenLessons.length) return;
    const now = new Date().toISOString();
    const created: SlideDeck = {
      id: crypto.randomUUID(),
      title: `Bài trình chiếu ${chosenLessons
        .map((lesson) => formatLessonLabel(lesson.number))
        .join(', ')}`,
      lessonIds: chosenLessons.map((lesson) => lesson.id),
      sourceVersions: Object.fromEntries(
        chosenLessons.map((lesson) => [lesson.id, lesson.updatedAt])
      ),
      style: 'bright',
      template: 'little-angel',
      slideCount: 6,
      audienceAge: '7-10',
      durationMinutes: 30,
      teachingFocus: 'balanced',
      imageStyle: 'auto',
      outline: [],
      outlineApproved: false,
      slides: [],
      createdAt: now,
      updatedAt: now,
    };
    setLessons(chosenLessons);
    await db.slideDecks.add(created);
    initialized.current = true;
    deckRef.current = created;
    setDeck(created);
    setStage('config');
    await refresh();
  };

  const openDeck = async (selected: SlideDeck) => {
    const loaded = (
      await Promise.all(selected.lessonIds.map((id) => db.lessons.get(id)))
    ).filter((lesson): lesson is Lesson => Boolean(lesson));
    if (loaded.length !== selected.lessonIds.length) {
      setError(
        'Một số bài nguồn đã bị xóa. Bản nháp vẫn được giữ; hãy khôi phục bài học từ sao lưu.'
      );
      return;
    }
    setLessons(loaded);
    initialized.current = true;
    deckRef.current = selected;
    setDeck(selected);
    setActiveSlide(0);
    setError('');
    setStage(
      selected.slides.length
        ? 'slides'
        : selected.outline.length
          ? 'outline'
          : 'config'
    );
  };

  const updateDeck = (patch: Partial<SlideDeck>) => {
    if (deck) {
      const next = { ...deck, ...patch };
      deckRef.current = next;
      setDeck(next);
      setError('');
    }
  };

  const selectTemplate = (templateId: SlideTemplateId) => {
    const spec = SLIDE_TEMPLATES[templateId];
    updateDeck({
      template: templateId,
      style: spec.legacyStyle,
    });
  };

  const generateImagesForSlides = async (
    targetSlides: LessonSlide[],
    currentDeck: SlideDeck
  ) => {
    if (!targetSlides.length || imageBusy) return;
    setImageBusy(true);
    setImageProgress(`Đang vẽ ảnh minh họa AI (0/${targetSlides.length})…`);
    try {
      const activeSpec = resolveSlideTemplate(currentDeck);
      const originalImages = new Map(targetSlides.map((slide) => [slide.id, slide.imageDataUrl || '']));
      const results = await generateAiIllustrations({
        items: targetSlides.map((s) => ({
          id: s.id,
          title: s.title,
          content: s.body,
          style: currentDeck.imageStyle && currentDeck.imageStyle !== 'auto' && currentDeck.imageStyle !== 'none'
            ? currentDeck.imageStyle : activeSpec.legacyStyle,
        })),
        accessCode,
        onProgress: (done, total) => {
          setImageProgress(`Đang vẽ ảnh minh họa AI (${done}/${total})…`);
        },
      });
      const byId = new Map(
        results.filter((r) => r.imageDataUrl).map((r) => [r.id, r.imageDataUrl])
      );
      if (byId.size > 0) {
        const latestDeck = deckRef.current ?? currentDeck;
        const nextSlides = latestDeck.slides.map((s) =>
          byId.has(s.id) && (s.imageDataUrl || '') === originalImages.get(s.id)
            ? { ...s, imageDataUrl: byId.get(s.id)!, imageDisabled: s.imageDisabled }
            : s
        );
        const updated = { ...latestDeck, slides: nextSlides };
        deckRef.current = updated;
        setDeck(updated);
      }
    } catch (e) {
      setError(
        `Đã tạo xong nội dung slide, nhưng chưa tạo được ảnh AI: ${
          e instanceof Error ? e.message : 'Vui lòng thử lại sau.'
        }`
      );
    } finally {
      setImageBusy(false);
      setImageProgress('');
    }
  };

  const request = async (action: 'outline' | 'content') => {
    if (!deck || busy) return;
    if (sourceChanged) {
      setError(
        'Bài nguồn đã thay đổi. Hãy tạo bản trình chiếu mới từ bài học hiện tại.'
      );
      return;
    }
    if (
      sources.some(
        (source) => source.text.length < 50 || source.text.length > 10000
      ) ||
      sources.reduce((sum, source) => sum + source.text.length, 0) > 30000
    ) {
      setError(
        'Nguồn phải có 50–10.000 ký tự mỗi bài và tối đa 30.000 ký tự tổng.'
      );
      return;
    }
    if (
      action === 'content' &&
      (!deck.outlineApproved || deck.outline.length !== deck.slideCount)
    ) {
      setError('Cần duyệt đủ dàn ý trước khi tạo slide.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const spec = resolveSlideTemplate(deck);
      const result = await requestSlides(
        {
          action,
          lessons: sources,
          slideCount: deck.slideCount,
          style: spec.legacyStyle,
          template: spec.id,
          audienceAge: deck.audienceAge ?? '7-10',
          durationMinutes: deck.durationMinutes ?? 30,
          teachingFocus: deck.teachingFocus ?? 'balanced',
          ...(action === 'content' ? { outline: deck.outline } : {}),
        },
        accessCode
      );
      if (action === 'outline') {
        const outline = result.outline as SlideDeck['outline'];
        if (!Array.isArray(outline) || outline.length !== deck.slideCount) {
          throw new Error('AI chưa tạo đủ dàn ý.');
        }
        updateDeck({ outline, outlineApproved: false, slides: [] });
        setStage('outline');
      } else {
        const generated = result.slides as Omit<
          LessonSlide,
          'id' | 'imageDataUrl'
        >[];
        if (!Array.isArray(generated) || generated.length !== deck.slideCount) {
          throw new Error('AI chưa tạo đủ slide.');
        }
        const createdSlides: LessonSlide[] = generated.map((slide, idx) => ({
          ...slide,
          id: crypto.randomUUID(),
          layout: inferSlideLayout(
            { ...slide, imageDataUrl: '' },
            idx,
            generated.length
          ),
          imageDataUrl: '',
        }));
        const nextDeck: SlideDeck = { ...deck, slides: createdSlides };
        deckRef.current = nextDeck;
        setDeck(nextDeck);
        setStage('slides');
        setActiveSlide(0);
        if (deck.imageStyle !== 'none') void generateImagesForSlides(createdSlides, nextDeck);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Không tạo được nội dung PowerPoint.'
      );
    } finally {
      setBusy(false);
    }
  };

  const repairSlide = async (index: number) => {
    if (!deck || busy || sourceChanged) return;
    setBusy(true);
    setError('');
    try {
      const spec = resolveSlideTemplate(deck);
      const repairOutline = deck.slides.map((slide) => ({
        title: slide.title || `Slide ${index + 1}`,
        purpose: deck.outline.find((item) => item.sourceLessonId === slide.sourceLessonId)?.purpose || 'Giúp thiếu nhi hiểu bài học.',
        sourceLessonId: slide.sourceLessonId,
      }));
      const result = await requestSlides({
        action: 'repair', lessons: sources, slideCount: deck.slides.length,
        style: spec.legacyStyle, template: spec.id, outline: repairOutline,
        targetIndex: index, audienceAge: deck.audienceAge ?? '7-10',
        durationMinutes: deck.durationMinutes ?? 30,
        teachingFocus: deck.teachingFocus ?? 'balanced',
      }, accessCode);
      const replacement = (result.slides as LessonSlide[])[0];
      if (!replacement) throw new Error('AI chưa tạo lại được slide.');
      updateDeck({ slides: deck.slides.map((slide, at) => at === index
        ? { ...slide, ...replacement, id: slide.id, imageDataUrl: '', generatedFromSource: false }
        : slide) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo lại được slide.');
    } finally {
      setBusy(false);
    }
  };

  const addActivitySlide = (kind: NonNullable<LessonSlide['activityKind']>) => {
    if (!deck || deck.slides.length >= 15) return;
    const sourceSlide = deck.slides[activeSlide];
    const labels = {
      warmup: ['Khởi động', `Khi nghe “${sourceSlide.title}”, em nghĩ đến điều gì?`],
      discussion: ['Cùng thảo luận', `Điều gì trong “${sourceSlide.title}” có thể áp dụng hôm nay?`],
      review: ['Ôn tập nhanh', `Em nhớ được điều quan trọng nào về “${sourceSlide.title}”?`],
    } as const;
    const activity: LessonSlide = {
      id: crypto.randomUUID(), title: labels[kind][0], body: labels[kind][1],
      layout: 'illustration', activityKind: kind, activityAnswer: '',
      sourceLessonId: sourceSlide.sourceLessonId,
      sourceExcerpt: sourceSlide.sourceExcerpt,
      imageDataUrl: '', imageDisabled: true,
    };
    const slides = [...deck.slides];
    slides.splice(activeSlide + 1, 0, activity);
    updateDeck({ slides, slideCount: slides.length });
    setActiveSlide(activeSlide + 1);
  };

  const moveSlide = (from: number, to: number) => {
    if (!deck || to < 0 || to >= deck.slides.length) return;
    const copy = [...deck.slides];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    updateDeck({ slides: copy });
    setActiveSlide(to);
  };

  const duplicateSlideAt = (index: number) => {
    if (!deck || deck.slides.length >= 15) return;
    const target = deck.slides[index];
    if (!target) return;
    const clone: LessonSlide = {
      ...target,
      id: crypto.randomUUID(),
      title: `${target.title} (Bản sao)`.slice(0, 100),
    };
    const nextSlides = [
      ...deck.slides.slice(0, index + 1),
      clone,
      ...deck.slides.slice(index + 1),
    ];
    updateDeck({ slides: nextSlides, slideCount: nextSlides.length });
    setActiveSlide(index + 1);
  };

  const deleteSlideAt = (index: number) => {
    if (!deck || deck.slides.length <= 1) return;
    const nextSlides = deck.slides.filter((_, idx) => idx !== index);
    updateDeck({ slides: nextSlides, slideCount: nextSlides.length });
    setActiveSlide(Math.max(0, Math.min(activeSlide, nextSlides.length - 1)));
  };

  const exportDeck = async () => {
    if (!deck || busy) return;
    setBusy(true);
    setError('');
    try {
      const texts = Object.fromEntries(sources.map((source) => [source.id, source.text]));
      const spec = resolveSlideTemplate(deck);
      const firstError = deck.slides.flatMap((slide, index) => reviewSlide(slide, index, deck, texts, spec)
        .filter((issue) => issue.severity === 'error')
        .map((issue) => `Slide ${index + 1}: ${issue.message}`))[0];
      if (firstError) throw new Error(`Cần sửa trước khi xuất: ${firstError}`);
      await flushSave();
      downloadPptx(await buildPptxBlob(deck), deck.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không xuất được PPTX.');
    } finally {
      setBusy(false);
    }
  };

  const activeSpec = deck
    ? resolveSlideTemplate(deck)
    : SLIDE_TEMPLATES['little-angel'];
  const currentSlide = deck?.slides[activeSlide] ?? null;
  const sourceTexts = Object.fromEntries(sources.map((source) => [source.id, source.text]));
  const review = deck ? deck.slides.map((slide, index) => reviewSlide(slide, index, deck, sourceTexts, activeSpec)) : [];
  const issueCount = review.reduce((count, issues) => count + issues.length, 0);

  return (
    <div className="min-h-screen bg-[#FFF9EE] text-[#3D2C1E]">
      <main className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 py-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D5BE] pb-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={
              stage === 'list'
                ? onBack
                : () => {
                    void flushSave()
                      .then(() => {
                        setStage('list');
                        setDeck(null);
                        deckRef.current = null;
                        initialized.current = false;
                        void refresh();
                      })
                      .catch(() => undefined);
                  }
            }
          >
            <ArrowLeft className="w-4 h-4" />
            {stage === 'list' ? 'Thư viện bài học' : 'Danh sách bản nháp'}
          </Button>

          {deck && (
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                saveStatus === 'error'
                  ? 'bg-[#EFCBD1]/60 text-[#7A222E] border-[#DDA8B1]'
                  : saveStatus === 'saved'
                    ? 'bg-[#C7D9B7]/60 text-[#284A24] border-[#A7C192]'
                    : 'bg-[#F5E9D5] text-[#5B4636] border-[#DFCCB2]'
              }`}
            >
              {saveStatus === 'saved' && <Check className="w-3.5 h-3.5" />}
              {saveStatus === 'saving'
                ? 'Đang lưu bản nháp…'
                : saveStatus === 'error'
                  ? 'Lỗi lưu'
                  : 'Đã lưu bản nháp'}
            </span>
          )}
        </div>

        <div>
          <h1 className="sb-h1">AI tạo PowerPoint Giáo lý</h1>
          <p className="mt-1 text-sm text-[#7A6352]">
            Thiết kế bài trình chiếu 16:9 với {SLIDE_TEMPLATE_LIST.length} chủ đề dùng cho mọi bài học, 6 bố cục và hình minh họa tự động.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3.5 text-sm font-medium text-[#7A222E]"
          >
            {error}
          </p>
        )}

        {/* STAGE 0: DECK LIST & NEW DECK LAUNCHER */}
        {stage === 'list' && (
          <div className="space-y-5">
            {initialLessons.length > 0 ? (
              <div className="sb-paper-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9A7438]">
                    Bài học đã chọn làm nguồn
                  </p>
                  <p className="font-serif text-lg font-bold text-[#3D2C1E] mt-0.5">
                    {initialLessons
                      .map((l) => `${formatLessonLabel(l.number)}: ${l.title}`)
                      .join(' · ')}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="default"
                  size="lg"
                  onClick={() => void createDeckFromLessons(initialLessons)}
                >
                  <Plus className="w-4 h-4 text-[#F5DE9B]" />
                  Tạo từ {initialLessons.length} bài đã chọn
                </Button>
              </div>
            ) : (
              allLessons.length > 0 && (
                <section className="sb-card p-5 space-y-3">
                  <h2 className="sb-h2">Chọn bài học để tạo PowerPoint mới</h2>
                  <div className="max-h-48 overflow-y-auto divide-y divide-[#EFE3D2] rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] px-3">
                    {allLessons.map((lesson) => (
                      <label
                        key={lesson.id}
                        className="flex items-center gap-3 py-2.5 text-sm cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded accent-[#5B4636]"
                          checked={quickSelectedLessonIds.includes(lesson.id)}
                          onChange={() =>
                            setQuickSelectedLessonIds((ids) =>
                              ids.includes(lesson.id)
                                ? ids.filter((id) => id !== lesson.id)
                                : [...ids, lesson.id]
                            )
                          }
                        />
                        <span className="font-semibold text-[#3D2C1E]">
                          {formatLessonLabel(lesson.number)}: {lesson.title}
                        </span>
                      </label>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="default"
                    disabled={!quickSelectedLessonIds.length}
                    onClick={() =>
                      void createDeckFromLessons(
                        allLessons.filter((l) =>
                          quickSelectedLessonIds.includes(l.id)
                        )
                      )
                    }
                  >
                    <Plus className="w-4 h-4 text-[#F5DE9B]" />
                    Bắt đầu tạo bài trình chiếu ({quickSelectedLessonIds.length} bài)
                  </Button>
                </section>
              )
            )}

            <section className="sb-card p-5 space-y-3">
              <h2 className="sb-h2">Bản nháp đã lưu</h2>
              {decks.length ? (
                <div className="divide-y divide-[#EFE3D2]">
                  {decks.map((item) => {
                    const tpl = resolveSlideTemplate(item);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-sm sm:text-base text-[#3D2C1E]">
                              {item.title}
                            </strong>
                            <Badge variant="neutral">{tpl.name}</Badge>
                          </div>
                          <p className="text-xs text-[#7A6352] mt-0.5">
                            {item.slides.length}/{item.slideCount} slide ·{' '}
                            {new Date(item.updatedAt).toLocaleString('vi-VN')}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void openDeck(item)}
                          >
                            Mở
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-[#A63434] hover:text-[#7A222E]"
                            onClick={async () => {
                              if (
                                window.confirm(`Xóa bản nháp "${item.title}"?`)
                              ) {
                                await db.slideDecks.delete(item.id);
                                await refresh();
                              }
                            }}
                          >
                            Xóa
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#7A6352]">
                  Chưa có bản nháp PowerPoint nào được lưu trên trình duyệt.
                </p>
              )}
            </section>
          </div>
        )}

        {/* STAGES 1–4: ACTIVE DECK WORKSPACE */}
        {deck && stage !== 'list' && (
          <>
            {/* Step Progress Pills */}
            <div className="flex flex-wrap gap-2 text-xs sm:text-sm font-semibold">
              {(['config', 'outline', 'slides', 'preview'] as const).map(
                (step, index) => (
                  <span
                    key={step}
                    className={`rounded-full px-3.5 py-1 border ${
                      stage === step
                        ? 'bg-[#5B4636] text-[#FFF9EE] border-[#5B4636]'
                        : 'bg-[#F5E9D5] text-[#5B4636] border-[#DFCCB2]'
                    }`}
                  >
                    {index + 1}.{' '}
                    {['Thiết lập & Chọn mẫu', 'Dàn ý', 'Chỉnh sửa slide', 'Xem trước & Xuất'][
                      index
                    ]}
                  </span>
                )
              )}
            </div>

            {/* STAGE 1: CONFIG & TEMPLATE GALLERY */}
            {stage === 'config' && (
              <section className="sb-card p-5 sm:p-6 space-y-6">
                <div>
                  <h2 className="sb-h2">Thiết lập bài trình chiếu</h2>
                  <p className="text-xs sm:text-sm text-[#7A6352] mt-0.5">
                    Nguồn: {lessons.map((lesson) => formatLessonLabel(lesson.number)).join(', ')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <label className="sm:col-span-8 block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                    <span>Tên bài trình chiếu</span>
                    <input
                      className="sb-input"
                      value={deck.title}
                      onChange={(e) => updateDeck({ title: e.target.value })}
                    />
                  </label>

                  <label className="sm:col-span-4 block space-y-1.5 text-sm font-semibold text-[#4A382B]">
                    <span>Số slide</span>
                    <input
                      className="sb-input"
                      type="number"
                      min={3}
                      max={15}
                      value={deck.slideCount}
                      onChange={(e) =>
                        updateDeck({
                          slideCount: Number(e.target.value),
                          outline: [],
                          outlineApproved: false,
                          slides: [],
                        })
                      }
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1.5 text-sm font-semibold text-[#4A382B]">
                    <span>Nhóm tuổi</span>
                    <select className="sb-input" value={deck.audienceAge ?? '7-10'} onChange={(e) => updateDeck({ audienceAge: e.target.value as SlideDeck['audienceAge'], outline: [], outlineApproved: false, slides: [] })}>
                      <option value="7-10">7–10 tuổi</option><option value="11-13">11–13 tuổi</option><option value="14-17">14–17 tuổi</option>
                    </select>
                  </label>
                  <label className="space-y-1.5 text-sm font-semibold text-[#4A382B]">
                    <span>Thời lượng (phút)</span>
                    <input className="sb-input" type="number" min={10} max={120} value={deck.durationMinutes ?? 30} onChange={(e) => updateDeck({ durationMinutes: Number(e.target.value), outline: [], outlineApproved: false, slides: [] })} />
                  </label>
                  <label className="space-y-1.5 text-sm font-semibold text-[#4A382B]">
                    <span>Trọng tâm bài dạy</span>
                    <select className="sb-input" value={deck.teachingFocus ?? 'balanced'} onChange={(e) => updateDeck({ teachingFocus: e.target.value as SlideDeck['teachingFocus'], outline: [], outlineApproved: false, slides: [] })}>
                      <option value="balanced">Cân bằng</option><option value="scripture">Lời Chúa</option><option value="catechism">Hỏi đáp giáo lý</option><option value="practice">Thực hành sống đạo</option>
                    </select>
                  </label>
                </div>

                <label className="block max-w-sm space-y-1.5 text-sm font-semibold text-[#4A382B]">
                  <span>Phong cách ảnh minh họa</span>
                  <select className="sb-input" value={deck.imageStyle ?? 'auto'} onChange={(e) => updateDeck({ imageStyle: e.target.value as SlideDeck['imageStyle'] })}>
                    <option value="auto">Theo chủ đề trình chiếu</option><option value="bright">Tươi sáng</option><option value="calm">Dịu nhẹ</option><option value="simple">Tối giản</option><option value="none">Không tạo ảnh tự động</option>
                  </select>
                </label>

                {/* PowerPoint design templates */}
                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#4A382B]">
                    Chọn chủ đề trình chiếu ({SLIDE_TEMPLATE_LIST.length} mẫu, dùng được với mọi bài học)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {SLIDE_TEMPLATE_LIST.map((tpl) => {
                      const isSelected = activeSpec.id === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          data-testid={`ppt-template-${tpl.id}`}
                          onClick={() => selectTemplate(tpl.id)}
                          className={`group rounded-2xl border-2 p-3 text-left transition-all flex flex-col justify-between gap-2.5 ${
                            isSelected
                              ? 'border-[#5B4636] bg-[#F5E9D5]/80 ring-2 ring-[#C7A46A]/60 shadow-storybook'
                              : 'border-[#E5D5BE] bg-[#FFFCF7] hover:border-[#C7A46A]'
                          }`}
                        >
                          {/* Mini 16:9 Template Swatch */}
                          <div
                            style={{
                              backgroundColor: `#${tpl.bgHex}`,
                              borderColor: `#${tpl.borderHex}`,
                            }}
                            className="relative aspect-video w-full rounded-xl border overflow-hidden p-2.5 flex flex-col justify-between"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                style={{
                                  backgroundColor: `#${tpl.accentHex}`,
                                  color: `#${tpl.badgeTextHex}`,
                                }}
                                className="rounded-full px-2 py-0.5 text-[9px] font-bold"
                              >
                                16:9
                              </span>
                              <span
                                style={{
                                  backgroundColor: `#${tpl.accentSoftHex}`,
                                }}
                                className="h-3 w-3 rounded-full"
                              />
                            </div>
                            <div
                              style={{
                                backgroundColor: `#${tpl.secondarySurfaceHex}`,
                                borderColor: `#${tpl.borderHex}`,
                              }}
                              className="rounded-lg border px-2 py-1.5"
                            >
                              <div
                                style={{ backgroundColor: `#${tpl.headingHex}` }}
                                className="h-1.5 w-3/4 rounded mb-1 opacity-80"
                              />
                              <div
                                style={{ backgroundColor: `#${tpl.mutedHex}` }}
                                className="h-1 w-1/2 rounded opacity-60"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-serif text-sm font-bold text-[#3D2C1E]">
                                {tpl.name}
                              </span>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#3B6E45] shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-[#9A7438] mt-0.5">
                              {tpl.subtitle}
                            </p>
                            <p className="text-[11px] text-[#7A6352] mt-1 line-clamp-2 leading-snug">
                              {tpl.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block max-w-sm space-y-1.5 text-sm font-semibold text-[#4A382B]">
                  <span>Mã truy cập AI (nếu có)</span>
                  <input
                    type="password"
                    className="sb-input"
                    value={accessCode}
                    onChange={(e) => {
                      setAccessCode(e.target.value);
                      setStoredAccessCode(e.target.value);
                    }}
                  />
                </label>

                <details className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE]/80 p-3.5 text-sm">
                  <summary className="cursor-pointer font-semibold text-[#5B4636]">
                    Xem nội dung nguồn gửi đến AI
                  </summary>
                  <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto">
                    {sources.map((source) => (
                      <div
                        key={source.id}
                        className="rounded-lg bg-[#FFFCF7] border border-[#EFE3D2] p-3"
                      >
                        <strong className="text-[#3D2C1E]">{source.title}</strong>
                        <p className="mt-1 whitespace-pre-wrap text-xs text-[#5B4636]">
                          {source.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>

                <Button
                  type="button"
                  variant="default"
                  size="lg"
                  disabled={
                    busy ||
                    deck.slideCount < 3 ||
                    deck.slideCount > 15 ||
                    (deck.durationMinutes ?? 30) < 10 ||
                    (deck.durationMinutes ?? 30) > 120 ||
                    !deck.title.trim()
                  }
                  onClick={() => void request('outline')}
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#F5DE9B]" />
                  )}
                  {busy ? 'Đang tạo…' : 'AI tạo dàn ý'}
                </Button>
              </section>
            )}

            {/* STAGE 2: OUTLINE REVIEW */}
            {stage === 'outline' && (
              <section className="sb-card p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="sb-h2">Duyệt dàn ý</h2>
                  <p className="text-sm text-[#7A6352]">
                    Kiểm tra hoặc điều chỉnh tiêu đề và mục đích từng slide trước khi AI soạn nội dung chi tiết.
                  </p>
                </div>

                <div className="space-y-3">
                  {deck.outline.map((item, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE]/75 p-3.5 sm:grid-cols-[1fr_1fr_170px]"
                    >
                      <label className="text-xs sm:text-sm font-semibold text-[#4A382B]">
                        <span>Tiêu đề</span>
                        <input
                          className="sb-input mt-1"
                          value={item.title}
                          onChange={(e) =>
                            updateDeck({
                              outline: deck.outline.map((entry, i) =>
                                i === index
                                  ? { ...entry, title: e.target.value }
                                  : entry
                              ),
                              outlineApproved: false,
                              slides: [],
                            })
                          }
                        />
                      </label>

                      <label className="text-xs sm:text-sm font-semibold text-[#4A382B]">
                        <span>Mục đích</span>
                        <input
                          className="sb-input mt-1"
                          value={item.purpose}
                          onChange={(e) =>
                            updateDeck({
                              outline: deck.outline.map((entry, i) =>
                                i === index
                                  ? { ...entry, purpose: e.target.value }
                                  : entry
                              ),
                              outlineApproved: false,
                              slides: [],
                            })
                          }
                        />
                      </label>

                      <label className="text-xs sm:text-sm font-semibold text-[#4A382B]">
                        <span>Bài nguồn</span>
                        <select
                          className="sb-input mt-1"
                          value={item.sourceLessonId}
                          onChange={(e) =>
                            updateDeck({
                              outline: deck.outline.map((entry, i) =>
                                i === index
                                  ? { ...entry, sourceLessonId: e.target.value }
                                  : entry
                              ),
                              outlineApproved: false,
                              slides: [],
                            })
                          }
                        >
                          {lessons.map((lesson) => (
                            <option key={lesson.id} value={lesson.id}>
                              {formatLessonLabel(lesson.number)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStage('config')}
                  >
                    Quay lại thiết lập
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      updateDeck({ outlineApproved: true });
                      setStage('slides');
                    }}
                  >
                    <Check className="w-4 h-4 text-[#F5DE9B]" />
                    Duyệt dàn ý
                  </Button>
                </div>
              </section>
            )}

            {/* STAGE 3: SLIDE EDITOR (4 TEMPLATES + 6 LAYOUTS + REORDER/DUPLICATE + LIVE PREVIEW) */}
            {stage === 'slides' && (
              <section className="sb-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="sb-h2">Chỉnh sửa slide</h2>
                    <p className="text-xs sm:text-sm text-[#7A6352]">
                      Mẫu đang chọn: <strong>{activeSpec.name}</strong> · Có thể đổi mẫu, bố cục, sắp xếp hoặc nhân bản từng slide.
                    </p>
                  </div>

                  {/* Quick Template Switcher */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#5B4636]">
                      Mẫu:
                    </span>
                    <select
                      aria-label="Đổi mẫu trình chiếu"
                      value={activeSpec.id}
                      onChange={(e) =>
                        selectTemplate(e.target.value as SlideTemplateId)
                      }
                      className="h-9 rounded-xl border border-[#DECBB2] bg-[#FFF9EE] px-3 text-xs font-semibold text-[#3D2C1E]"
                    >
                      {SLIDE_TEMPLATE_LIST.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!deck.slides.length ? (
                  <div className="rounded-2xl border border-[#E5D5BE] bg-[#FFF9EE] p-6 space-y-3 text-center">
                    <p className="text-sm text-[#5B4636]">
                      Dàn ý đã được duyệt ({deck.outline.length} slide). Nhấn nút bên dưới để AI soạn nội dung và tự động vẽ hình minh họa riêng cho từng slide.
                    </p>
                    <Button
                      type="button"
                      variant="default"
                      size="lg"
                      disabled={busy || !deck.outlineApproved}
                      onClick={() => void request('content')}
                    >
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-[#F5DE9B]" />
                      )}
                      {busy ? 'Đang tạo…' : 'AI tạo nội dung slide'}
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Slide Tabs Strip */}
                    <div className="flex flex-wrap gap-1.5">
                      {deck.slides.map((slide, index) => (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setActiveSlide(index)}
                          className={`rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors ${
                            index === activeSlide
                              ? 'bg-[#5B4636] text-[#FFF9EE] border-[#5B4636]'
                              : 'bg-[#FFFCF7] text-[#5B4636] border-[#DECBB2] hover:bg-[#F5E9D5]'
                          }`}
                        >
                          Slide {index + 1}{review[index]?.length ? ` · ${review[index].length} cần xem` : ''}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-3.5 space-y-2">
                      <p className="text-sm font-semibold text-[#3D2C1E]">Kiểm tra bài trình chiếu: {issueCount ? `${issueCount} điểm cần xem` : 'đã qua kiểm tra tự động'}</p>
                      <p className="text-xs text-[#7A6352]">Kiểm tra câu nguồn, nội dung trùng, độ dài chữ, ảnh và độ tương phản. Hãy xem lại trước khi xuất.</p>
                      {review[activeSlide]?.map((issue, index) => <p key={`${issue.code}-${index}`} className={`text-xs ${issue.severity === 'error' ? 'text-[#A63434]' : 'text-[#8A5A19]'}`}>• {issue.message}</p>)}
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" size="sm" disabled={busy || sourceChanged} onClick={() => void repairSlide(activeSlide)}><Sparkles className="w-3.5 h-3.5" />{busy ? 'Đang tạo lại…' : 'AI tạo lại slide này'}</Button>
                        <span className="text-xs text-[#7A6352] self-center">Chỉ thay nội dung của slide đang chọn.</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-3">
                      <span className="text-xs font-semibold text-[#4A382B]">Thêm hoạt động:</span>
                      {([['warmup', 'Khởi động'], ['discussion', 'Thảo luận'], ['review', 'Ôn tập']] as const).map(([kind, label]) =>
                        <Button key={kind} type="button" variant="outline" size="sm" disabled={deck.slides.length >= 15} onClick={() => addActivitySlide(kind)}><Plus className="w-3.5 h-3.5" />{label}</Button>
                      )}
                    </div>

                    {imageProgress && (
                      <p
                        role="status"
                        className="flex items-center gap-2 rounded-xl border border-[#96C6DA] bg-[#B9DDEB]/45 p-3 text-xs sm:text-sm font-semibold text-[#234354]"
                      >
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        {imageProgress}
                      </p>
                    )}

                    {currentSlide && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Left Column: Form Controls */}
                        <div className="lg:col-span-6 space-y-4">
                          {/* Reorder, Duplicate & Layout Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-2.5">
                            <label className="flex items-center gap-2 text-xs font-semibold text-[#4A382B]">
                              <LayoutTemplate className="w-4 h-4 text-[#9A7438]" />
                              <span>Bố cục:</span>
                              <select
                                aria-label="Bố cục slide"
                                value={inferSlideLayout(
                                  currentSlide,
                                  activeSlide,
                                  deck.slides.length
                                )}
                                onChange={(e) =>
                                  updateDeck({
                                    slides: deck.slides.map((s, idx) =>
                                      idx === activeSlide
                                        ? {
                                            ...s,
                                            layout: e.target
                                              .value as SlideLayoutId,
                                          }
                                        : s
                                    ),
                                  })
                                }
                                className="rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2.5 py-1 text-xs font-semibold text-[#3D2C1E]"
                              >
                                {SLIDE_LAYOUT_IDS.map((layoutId) => (
                                  <option key={layoutId} value={layoutId}>
                                    {SLIDE_LAYOUT_LABELS[layoutId].label}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                title="Chuyển slide lên trước"
                                disabled={activeSlide === 0}
                                onClick={() =>
                                  moveSlide(activeSlide, activeSlide - 1)
                                }
                                className="p-1.5 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636] hover:bg-[#F5E9D5] disabled:opacity-40"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Chuyển slide xuống sau"
                                disabled={
                                  activeSlide === deck.slides.length - 1
                                }
                                onClick={() =>
                                  moveSlide(activeSlide, activeSlide + 1)
                                }
                                className="p-1.5 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636] hover:bg-[#F5E9D5] disabled:opacity-40"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Nhân bản slide này"
                                onClick={() => duplicateSlideAt(activeSlide)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2 py-1 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                Nhân bản
                              </button>
                              <button
                                type="button"
                                title="Xóa slide này"
                                disabled={deck.slides.length <= 1}
                                onClick={() => deleteSlideAt(activeSlide)}
                                className="p-1.5 rounded-lg border border-[#DDA8B1] bg-[#FFFCF7] text-[#A63434] hover:bg-[#EFCBD1]/45 disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <label className="block space-y-1 text-sm font-semibold text-[#4A382B]">
                            <span>Tiêu đề</span>
                            <input
                              className="sb-input"
                              maxLength={100}
                              value={currentSlide.title}
                              onChange={(e) =>
                                updateDeck({
                                  slides: deck.slides.map((slide, index) =>
                                    index === activeSlide
                                      ? { ...slide, title: e.target.value, generatedFromSource: false }
                                      : slide
                                  ),
                                })
                              }
                            />
                          </label>

                          <label className="block space-y-1 text-sm font-semibold text-[#4A382B]">
                            <span>Nội dung</span>
                            <textarea
                              className="sb-input"
                              rows={5}
                              maxLength={350}
                              value={currentSlide.body}
                              onChange={(e) =>
                                updateDeck({
                                  slides: deck.slides.map((slide, index) =>
                                    index === activeSlide
                                      ? { ...slide, body: e.target.value, generatedFromSource: false }
                                      : slide
                                  ),
                                })
                              }
                            />
                          </label>
                          <p className="text-xs text-[#7A6352]">
                            {currentSlide.body.length}/350 ký tự.
                          </p>

                          {currentSlide.activityKind && <label className="block space-y-1 text-sm font-semibold text-[#4A382B]"><span>Gợi ý trả lời (chỉ hiện trong ghi chú)</span><textarea className="sb-input" rows={3} maxLength={500} value={currentSlide.activityAnswer ?? ''} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, activityAnswer: e.target.value } : slide) })} /></label>}

                          <label className="block space-y-1 text-sm font-semibold text-[#4A382B]"><span>Ghi chú cho giáo lý viên</span><textarea className="sb-input" rows={3} maxLength={1200} placeholder="Lời dẫn, câu hỏi gợi mở, thời gian dành cho slide…" value={currentSlide.speakerNotes ?? ''} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, speakerNotes: e.target.value } : slide) })} /></label>

                          {/* Illustration Controls */}
                          <div className="space-y-2.5 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-3.5">
                            <p className="text-xs font-bold uppercase tracking-wide text-[#5B4636]">
                              Hình minh họa slide
                            </p>
                            <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4A382B]">Phong cách ảnh chung
                              <select className="rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2 py-1" value={deck.imageStyle ?? 'auto'} onChange={(e) => updateDeck({ imageStyle: e.target.value as SlideDeck['imageStyle'] })}>
                                <option value="auto">Theo chủ đề</option><option value="bright">Tươi sáng</option><option value="calm">Dịu nhẹ</option><option value="simple">Tối giản</option><option value="none">Không tạo tự động</option>
                              </select>
                            </label>
                            <label className="flex items-center gap-2 text-xs text-[#5B4636]"><input type="checkbox" checked={Boolean(currentSlide.imageDisabled)} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, imageDisabled: e.target.checked } : slide) })} />Ẩn ảnh trên slide này</label>
                            {currentSlide.imageDataUrl && !currentSlide.imageDisabled && <div className="flex items-center gap-3 rounded-lg border border-[#DECBB2] bg-white p-2"><img src={currentSlide.imageDataUrl} alt={`Ảnh sẽ xuất cho ${currentSlide.title}`} className="h-20 w-28 rounded object-contain" /><span className="text-xs text-[#5B4636]">Ảnh hiện tại sẽ được đưa vào PowerPoint. Có thể vẽ lại, chọn ảnh bài học hoặc tải ảnh riêng.</span></div>}

                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                type="button"
                                variant="pastelBlue"
                                size="sm"
                                disabled={imageBusy || busy}
                                onClick={() =>
                                  void generateImagesForSlides(
                                    [currentSlide],
                                    deck
                                  )
                                }
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                {imageBusy
                                  ? 'Đang vẽ…'
                                  : currentSlide.imageDataUrl
                                    ? 'AI vẽ lại ảnh slide này'
                                    : 'AI vẽ ảnh slide này'}
                              </Button>

                              {deck.slides.some((s) => !s.imageDataUrl && !s.imageDisabled) && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={imageBusy || busy}
                                  onClick={() =>
                                    void generateImagesForSlides(
                                      deck.slides.filter((s) => !s.imageDataUrl && !s.imageDisabled),
                                      deck
                                    )
                                  }
                                >
                                  AI vẽ cho tất cả slide trống
                                </Button>
                              )}

                              <Button type="button" variant="outline" size="sm" disabled={imageBusy || busy} onClick={() => void generateImagesForSlides(deck.slides.filter((slide) => !slide.imageDisabled), deck)}>AI vẽ lại toàn bộ ảnh</Button>

                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => uploadImgRef.current?.click()}
                              >
                                <Upload className="w-3.5 h-3.5" />
                                Tải ảnh riêng
                              </Button>

                              {currentSlide.imageDataUrl && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="text-[#A63434]"
                                  onClick={() =>
                                    updateDeck({
                                      slides: deck.slides.map((slide, index) =>
                                        index === activeSlide
                                          ? { ...slide, imageDataUrl: '' }
                                          : slide
                                      ),
                                    })
                                  }
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Bỏ ảnh
                                </Button>
                              )}

                              <input
                                ref={uploadImgRef}
                                hidden
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    const dataUrl = String(reader.result || '');
                                    if (dataUrl) {
                                      updateDeck({
                                        slides: deck.slides.map((s, idx) =>
                                          idx === activeSlide
                                            ? { ...s, imageDataUrl: dataUrl, imageDisabled: false }
                                            : s
                                        ),
                                      });
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                  e.target.value = '';
                                }}
                              />
                            </div>

                            {lessons.some((l) => l.imageDataUrl) && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <ImageIcon className="w-3.5 h-3.5 text-[#9A7438]" />
                                <span className="text-xs text-[#7A6352]">
                                  Hoặc dùng ảnh bài học:
                                </span>
                                {lessons
                                  .filter((l) => l.imageDataUrl)
                                  .map((lesson) => (
                                    <button
                                      key={lesson.id}
                                      type="button"
                                      onClick={() =>
                                        updateDeck({
                                          slides: deck.slides.map((s, idx) =>
                                            idx === activeSlide
                                              ? {
                                                  ...s,
                                                  imageDataUrl: lesson.imageDataUrl,
                                                  imageDisabled: false,
                                                }
                                              : s
                                          ),
                                        })
                                      }
                                      className="rounded-lg border border-[#DECBB2] bg-[#FFFCF7] px-2 py-1 text-xs font-semibold text-[#5B4636] hover:bg-[#F5E9D5]"
                                    >
                                      Ảnh bài {lesson.number}
                                    </button>
                                  ))}
                              </div>
                            )}
                          </div>

                          <p className="rounded-xl border border-[#EFE3D2] bg-[#FFF9EE] p-3 text-xs text-[#5B4636]">
                            <strong className="text-[#3D2C1E]">Nguồn đối chiếu:</strong>{' '}
                            {
                              lessons.find(
                                (lesson) =>
                                  lesson.id === currentSlide.sourceLessonId
                              )?.title
                            }{' '}
                            · &ldquo;{currentSlide.sourceExcerpt}&rdquo;
                          </p>
                        </div>

                        {/* Right Column: Live 16:9 WYSIWYG Preview */}
                        <div className="lg:col-span-6 space-y-2 lg:sticky lg:top-20">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#7A6352]">
                            Xem trước trực tiếp Slide {activeSlide + 1} ({activeSpec.name})
                          </p>
                          <SlideCanvasPreview
                            slide={currentSlide}
                            index={activeSlide}
                            total={deck.slides.length}
                            spec={activeSpec}
                            deckTitle={deck.title}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFE3D2]">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (
                            window.confirm(
                              'Sửa dàn ý sẽ xóa các slide đã tạo trong bản nháp này. Tiếp tục?'
                            )
                          ) {
                            updateDeck({ outlineApproved: false, slides: [] });
                            setStage('outline');
                          }
                        }}
                      >
                        Sửa dàn ý
                      </Button>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="gold"
                          onClick={() => setStage('preview')}
                        >
                          <Eye className="w-4 h-4" />
                          Xem trước
                        </Button>
                        <Button
                          type="button"
                          variant="default"
                          disabled={busy}
                          onClick={() => void exportDeck()}
                        >
                          <Download className="w-4 h-4 text-[#F5DE9B]" />
                          {busy ? 'Đang xuất…' : 'Tải PowerPoint (.pptx)'}
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}

            {/* STAGE 4: FULL DECK 16:9 PREVIEW & EXPORT */}
            {stage === 'preview' && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 sb-card p-4">
                  <div className="flex items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStage('slides')}
                    >
                      Chỉnh sửa
                    </Button>
                    <span className="text-xs sm:text-sm font-medium text-[#5B4636]">
                      Mẫu: <strong>{activeSpec.name}</strong> · {deck.slides.length} slide (16:9)
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="default"
                    size="lg"
                    disabled={busy}
                    onClick={() => void exportDeck()}
                  >
                    <Download className="w-4 h-4 text-[#F5DE9B]" />
                    {busy ? 'Đang xuất…' : 'Tải PowerPoint (.pptx)'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {deck.slides.map((slide, index) => (
                    <SlideCanvasPreview
                      key={slide.id}
                      slide={slide}
                      index={index}
                      total={deck.slides.length}
                      spec={activeSpec}
                      deckTitle={deck.title}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
