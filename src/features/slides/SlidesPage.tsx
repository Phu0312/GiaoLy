import React, { useEffect, useMemo, useRef, useState } from 'react';
import { db } from '@/database/db';
import { Lesson } from '@/types/lesson';
import { SlideDeck, LessonSlide } from '@/types/slides';
import { buildPptxBlob, downloadPptx } from '@/services/pptxService';
import {
  generateAiIllustrations,
  getOrCreateClientSessionId,
  getStoredAccessCode,
  setStoredAccessCode,
} from '@/features/ai-quiz-generator/aiQuizApiClient';

const styleLabels = { bright: 'Tươi sáng', calm: 'Dịu nhẹ', simple: 'Tối giản' };
const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
const buttonClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';

function formatLessonLabel(num: string): string {
  const trimmed = num.trim();
  return /^bài\s/i.test(trimmed) ? trimmed : `Bài ${trimmed}`;
}

export function slideSource(lesson: Lesson): string {
  return [
    `${formatLessonLabel(lesson.number)}: ${lesson.title}`,
    lesson.scripture && `Lời Chúa: ${lesson.scripture} ${lesson.scriptureReference}`,
    ...lesson.keyPoints.map((point) => `Ý chính: ${point}`),
    ...lesson.qa.map((qa) => `${qa.number}. H. ${qa.question}\nT. ${qa.answer}`),
    lesson.poem && `Thơ: ${lesson.poem}`,
    lesson.prayer && `Cầu nguyện: ${lesson.prayer}`,
    lesson.practice && `Thực hành: ${lesson.practice}`,
  ].filter(Boolean).join('\n');
}

async function requestSlides(payload: unknown, accessCode: string): Promise<Record<string, unknown>> {
  const response = await fetch('/api/ai/slides', { method: 'POST', headers: { 'Content-Type': 'application/json',
    'x-ai-access-code': accessCode, 'x-client-session-id': getOrCreateClientSessionId() }, body: JSON.stringify(payload) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Không thể tạo slide (HTTP ${response.status}).`);
  return body;
}

interface Props { initialLessons: Lesson[]; onBack: () => void; }

export const SlidesPage: React.FC<Props> = ({ initialLessons, onBack }) => {
  const [decks, setDecks] = useState<SlideDeck[]>([]);
  const [deck, setDeck] = useState<SlideDeck | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons);
  const [stage, setStage] = useState<'list' | 'config' | 'outline' | 'slides' | 'preview'>('list');
  const [activeSlide, setActiveSlide] = useState(0);
  const [accessCode, setAccessCode] = useState(getStoredAccessCode());
  const [imageBusy, setImageBusy] = useState(false);
  const [imageProgress, setImageProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [error, setError] = useState('');
  const initialized = useRef(false);
  const saveSeq = useRef(0);
  const deckRef = useRef<SlideDeck | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const flushSave = async () => {
    const snapshot = deckRef.current;
    if (!snapshot || !initialized.current) return;
    const seq = saveSeq.current;
    setSaveStatus('saving');
    const job = saveQueue.current.catch(() => undefined).then(async () => {
      await db.slideDecks.put({ ...snapshot, updatedAt: new Date().toISOString() });
      if (seq === saveSeq.current) { setSaveStatus('saved'); await refresh(); }
    });
    saveQueue.current = job;
    try { await job; }
    catch (e) {
      setSaveStatus('error');
      setError(e instanceof Error ? e.message : 'Không lưu được bản nháp.');
      throw e;
    }
  };

  const refresh = async () => setDecks((await db.slideDecks.toArray()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  useEffect(() => { void refresh().catch((e) => setError(String(e))); }, []);
  useEffect(() => {
    if (!deck || !initialized.current) return;
    deckRef.current = deck;
    ++saveSeq.current;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => { void flushSave().catch(() => undefined); }, 500);
    return () => window.clearTimeout(timer);
  }, [deck]);
  useEffect(() => {
    if (saveStatus === 'saved') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [saveStatus]);

  const sources = useMemo(() => lessons.map((lesson) => ({ id: lesson.id, title: `Bài ${lesson.number}: ${lesson.title}`, text: slideSource(lesson) })), [lessons]);
  const sourceChanged = Boolean(deck && lessons.some((lesson) => deck.sourceVersions[lesson.id] !== lesson.updatedAt));

  const createDeck = async () => {
    if (!initialLessons.length) return;
    const now = new Date().toISOString();
    const created: SlideDeck = { id: crypto.randomUUID(), title: `Bài trình chiếu ${initialLessons.map((lesson) => formatLessonLabel(lesson.number)).join(', ')}`,
      lessonIds: initialLessons.map((lesson) => lesson.id), sourceVersions: Object.fromEntries(initialLessons.map((lesson) => [lesson.id, lesson.updatedAt])),
      style: 'bright', slideCount: 6, outline: [], outlineApproved: false, slides: [], createdAt: now, updatedAt: now };
    await db.slideDecks.add(created); initialized.current = true; deckRef.current = created; setDeck(created); setStage('config'); await refresh();
  };
  const openDeck = async (selected: SlideDeck) => {
    const loaded = (await Promise.all(selected.lessonIds.map((id) => db.lessons.get(id)))).filter((lesson): lesson is Lesson => Boolean(lesson));
    if (loaded.length !== selected.lessonIds.length) { setError('Một số bài nguồn đã bị xóa. Bản nháp vẫn được giữ; hãy khôi phục bài học từ sao lưu.'); return; }
    setLessons(loaded); initialized.current = true; deckRef.current = selected; setDeck(selected); setError('');
    setStage(selected.slides.length ? 'slides' : selected.outline.length ? 'outline' : 'config');
  };
  const updateDeck = (patch: Partial<SlideDeck>) => { if (deck) { const next = { ...deck, ...patch }; deckRef.current = next; setDeck(next); setError(''); } };
  const generateImagesForSlides = async (targetSlides: LessonSlide[], currentDeck: SlideDeck) => {
    if (!targetSlides.length || imageBusy) return;
    setImageBusy(true);
    setImageProgress(`Đang vẽ ảnh minh họa AI (0/${targetSlides.length})…`);
    try {
      const results = await generateAiIllustrations({
        items: targetSlides.map((s) => ({
          id: s.id,
          title: s.title,
          content: s.body,
          style: currentDeck.style,
        })),
        accessCode,
        onProgress: (done, total) => {
          setImageProgress(`Đang vẽ ảnh minh họa AI (${done}/${total})…`);
        },
      });
      const byId = new Map(results.filter((r) => r.imageDataUrl).map((r) => [r.id, r.imageDataUrl]));
      if (byId.size > 0) {
        const latestDeck = deckRef.current ?? currentDeck;
        const nextSlides = latestDeck.slides.map((s) =>
          byId.has(s.id) ? { ...s, imageDataUrl: byId.get(s.id)! } : s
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
    if (sourceChanged) { setError('Bài nguồn đã thay đổi. Hãy tạo bản trình chiếu mới từ bài học hiện tại.'); return; }
    if (sources.some((source) => source.text.length < 50 || source.text.length > 10000) || sources.reduce((sum, source) => sum + source.text.length, 0) > 30000) { setError('Nguồn phải có 50–10.000 ký tự mỗi bài và tối đa 30.000 ký tự tổng.'); return; }
    if (action === 'content' && (!deck.outlineApproved || deck.outline.length !== deck.slideCount)) { setError('Cần duyệt đủ dàn ý trước khi tạo slide.'); return; }
    setBusy(true); setError('');
    try {
      const result = await requestSlides({ action, lessons: sources, slideCount: deck.slideCount, style: deck.style,
        ...(action === 'content' ? { outline: deck.outline } : {}) }, accessCode);
      if (action === 'outline') {
        const outline = result.outline as SlideDeck['outline'];
        if (!Array.isArray(outline) || outline.length !== deck.slideCount) throw new Error('AI chưa tạo đủ dàn ý.');
        updateDeck({ outline, outlineApproved: false, slides: [] }); setStage('outline');
      } else {
        const generated = result.slides as Omit<LessonSlide, 'id' | 'imageDataUrl'>[];
        if (!Array.isArray(generated) || generated.length !== deck.slideCount) throw new Error('AI chưa tạo đủ slide.');
        const createdSlides: LessonSlide[] = generated.map((slide) => ({
          ...slide,
          id: crypto.randomUUID(),
          imageDataUrl: '',
        }));
        const nextDeck: SlideDeck = { ...deck, slides: createdSlides };
        deckRef.current = nextDeck;
        setDeck(nextDeck);
        setStage('slides');
        setActiveSlide(0);
        void generateImagesForSlides(createdSlides, nextDeck);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Không tạo được nội dung PowerPoint.'); }
    finally { setBusy(false); }
  };
  const exportDeck = async () => {
    if (!deck || busy) return;
    setBusy(true); setError('');
    try {
      await flushSave();
      downloadPptx(await buildPptxBlob(deck), deck.title);
    } catch (e) { setError(e instanceof Error ? e.message : 'Không xuất được PPTX.'); }
    finally { setBusy(false); }
  };

  return <main className="mx-auto max-w-5xl space-y-5 p-5 text-slate-900">
    <div className="flex flex-wrap items-center justify-between gap-3"><button className="text-sm font-semibold text-blue-700" onClick={stage === 'list' ? onBack : () => { void flushSave().then(() => { setStage('list'); setDeck(null); deckRef.current = null; initialized.current = false; void refresh(); }).catch(() => undefined); }}>← {stage === 'list' ? 'Thư viện bài học' : 'Danh sách bản nháp'}</button>{deck && <span role="status" className="text-sm text-slate-600">{saveStatus === 'saving' ? 'Đang lưu bản nháp…' : saveStatus === 'error' ? 'Lỗi lưu' : 'Đã lưu bản nháp'}</span>}</div>
    <div><h1 className="text-2xl font-bold">AI tạo PowerPoint</h1><p className="text-sm text-slate-600">Dùng bài học đã chọn làm nguồn; dàn ý và slide phải được giáo lý viên duyệt.</p></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {stage === 'list' && <div className="space-y-4">{initialLessons.length > 0 && <button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white" onClick={() => void createDeck()}>Tạo từ {initialLessons.length} bài đã chọn</button>}
      <section className="rounded-xl border bg-white p-5"><h2 className="font-bold">Bản nháp đã lưu</h2>{decks.length ? <div className="mt-3 divide-y">{decks.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 py-3"><div><strong>{item.title}</strong><p className="text-xs text-slate-500">{item.slides.length}/{item.slideCount} slide · {new Date(item.updatedAt).toLocaleString('vi-VN')}</p></div><div className="flex gap-2"><button className={buttonClass} onClick={() => void openDeck(item)}>Mở</button><button className={buttonClass + ' text-red-700'} onClick={async () => { if (window.confirm(`Xóa bản nháp "${item.title}"?`)) { await db.slideDecks.delete(item.id); await refresh(); } }}>Xóa</button></div></div>)}</div> : <p className="mt-2 text-sm text-slate-600">Chưa có bản nháp PowerPoint.</p>}</section></div>}
    {deck && stage !== 'list' && <>
      <div className="flex flex-wrap gap-2 text-sm">{(['config', 'outline', 'slides', 'preview'] as const).map((step, index) => <span key={step} className={`rounded-full px-3 py-1 ${stage === step ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{index + 1}. {['Thiết lập', 'Dàn ý', 'Slide', 'Xem trước'][index]}</span>)}</div>
      {stage === 'config' && <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-bold">Thiết lập bài trình chiếu</h2><p className="text-sm text-slate-600">Nguồn: {lessons.map((lesson) => `Bài ${lesson.number}`).join(', ')}</p>
        <label className="block text-sm font-semibold">Tên bài trình chiếu<input className={inputClass} value={deck.title} onChange={(e) => updateDeck({ title: e.target.value })}/></label>
        <label className="block text-sm font-semibold">Số slide<input className={inputClass + ' max-w-28'} type="number" min={3} max={15} value={deck.slideCount} onChange={(e) => updateDeck({ slideCount: Number(e.target.value), outline: [], outlineApproved: false, slides: [] })}/></label>
        <label className="block text-sm font-semibold">Phong cách<select className={inputClass + ' max-w-xs'} value={deck.style} onChange={(e) => updateDeck({ style: e.target.value as SlideDeck['style'] })}>{Object.entries(styleLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <details className="text-sm"><summary className="cursor-pointer font-semibold">Xem nội dung nguồn gửi đến AI</summary>{sources.map((source) => <div key={source.id} className="mt-2 rounded-lg bg-slate-50 p-3"><strong>{source.title}</strong><p className="mt-1 whitespace-pre-wrap">{source.text}</p></div>)}</details>
        <label className="block text-sm font-semibold">Mã truy cập AI<input type="password" className={inputClass + ' max-w-sm'} value={accessCode} onChange={(e) => { setAccessCode(e.target.value); setStoredAccessCode(e.target.value); }}/></label>
        <button disabled={busy || deck.slideCount < 3 || deck.slideCount > 15 || !deck.title.trim()} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={() => void request('outline')}>{busy ? 'Đang tạo…' : 'AI tạo dàn ý'}</button>
      </section>}
      {stage === 'outline' && <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-bold">Duyệt dàn ý</h2><p className="text-sm text-slate-600">Kiểm tra nội dung và bài nguồn trước khi tạo slide.</p>
        {deck.outline.map((item, index) => <div key={index} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_170px]"><label className="text-sm">Tiêu đề<input className={inputClass} value={item.title} onChange={(e) => updateDeck({ outline: deck.outline.map((entry, i) => i === index ? { ...entry, title: e.target.value } : entry), outlineApproved: false, slides: [] })}/></label><label className="text-sm">Mục đích<input className={inputClass} value={item.purpose} onChange={(e) => updateDeck({ outline: deck.outline.map((entry, i) => i === index ? { ...entry, purpose: e.target.value } : entry), outlineApproved: false, slides: [] })}/></label><label className="text-sm">Bài nguồn<select className={inputClass} value={item.sourceLessonId} onChange={(e) => updateDeck({ outline: deck.outline.map((entry, i) => i === index ? { ...entry, sourceLessonId: e.target.value } : entry), outlineApproved: false, slides: [] })}>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>Bài {lesson.number}</option>)}</select></label></div>)}
        <div className="flex gap-2"><button className={buttonClass} onClick={() => setStage('config')}>Quay lại thiết lập</button><button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white" onClick={() => { updateDeck({ outlineApproved: true }); setStage('slides'); }}>Duyệt dàn ý</button></div>
      </section>}
      {stage === 'slides' && <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="text-lg font-bold">Chỉnh sửa slide</h2>{!deck.slides.length ? <div className="space-y-3"><p className="text-sm text-slate-600">Dàn ý đã duyệt. AI sẽ tạo nội dung từ bài học đã chọn.</p><button disabled={busy || !deck.outlineApproved} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={() => void request('content')}>{busy ? 'Đang tạo…' : 'AI tạo nội dung slide'}</button></div> : <>
        <div className="flex flex-wrap gap-2">{deck.slides.map((slide, index) => <button key={slide.id} className={index === activeSlide ? 'rounded-lg bg-blue-600 px-3 py-1 text-sm text-white' : buttonClass} onClick={() => setActiveSlide(index)}>Slide {index + 1}</button>)}</div>
        {imageProgress && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm font-medium text-blue-800">{imageProgress}</p>}
        {deck.slides[activeSlide] && <div className="space-y-3"><label className="block text-sm font-semibold">Tiêu đề<input className={inputClass} maxLength={100} value={deck.slides[activeSlide].title} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, title: e.target.value } : slide) })}/></label><label className="block text-sm font-semibold">Nội dung<textarea className={inputClass} rows={6} maxLength={350} value={deck.slides[activeSlide].body} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, body: e.target.value } : slide) })}/></label><p className="text-xs text-slate-500">{deck.slides[activeSlide].body.length}/350 ký tự.</p><p className="rounded-lg bg-slate-50 p-3 text-sm"><strong>Nguồn:</strong> {lessons.find((lesson) => lesson.id === deck.slides[activeSlide].sourceLessonId)?.title} · “{deck.slides[activeSlide].sourceExcerpt}”</p>
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <label className="block text-sm font-semibold">Hình minh họa slide
            <select className={inputClass + ' max-w-sm'} value={lessons.some((l) => l.imageDataUrl === deck.slides[activeSlide].imageDataUrl) ? deck.slides[activeSlide].imageDataUrl : ''} onChange={(e) => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, imageDataUrl: e.target.value } : slide) })}>
              <option value="">{deck.slides[activeSlide].imageDataUrl && !lessons.some((l) => l.imageDataUrl === deck.slides[activeSlide].imageDataUrl) ? 'Đang dùng ảnh minh họa AI' : 'Không dùng ảnh'}</option>
              {lessons.filter((lesson) => lesson.imageDataUrl).map((lesson) => <option key={lesson.id} value={lesson.imageDataUrl}>Ảnh bài {lesson.number}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={imageBusy || busy} className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50" onClick={() => void generateImagesForSlides([deck.slides[activeSlide]], deck)}>{imageBusy ? 'Đang vẽ…' : deck.slides[activeSlide].imageDataUrl ? 'AI vẽ lại ảnh slide này' : 'AI vẽ ảnh slide này'}</button>
            {deck.slides.some((s) => !s.imageDataUrl) && <button type="button" disabled={imageBusy || busy} className={buttonClass + ' text-xs'} onClick={() => void generateImagesForSlides(deck.slides.filter((s) => !s.imageDataUrl), deck)}>AI vẽ cho tất cả slide trống</button>}
            {deck.slides[activeSlide].imageDataUrl && <button type="button" className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50" onClick={() => updateDeck({ slides: deck.slides.map((slide, index) => index === activeSlide ? { ...slide, imageDataUrl: '' } : slide) })}>Bỏ ảnh</button>}
          </div>
          {deck.slides[activeSlide].imageDataUrl && <img src={deck.slides[activeSlide].imageDataUrl} alt="Xem trước ảnh minh họa slide" className="mt-2 max-h-40 rounded-lg border bg-white object-contain p-1"/>}
        </div></div>}
        <div className="flex gap-2"><button className={buttonClass} onClick={() => { if (window.confirm('Sửa dàn ý sẽ xóa các slide đã tạo trong bản nháp này. Tiếp tục?')) { updateDeck({ outlineApproved: false, slides: [] }); setStage('outline'); } }}>Sửa dàn ý</button><button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white" onClick={() => setStage('preview')}>Xem trước</button></div></>}
      </section>}
      {stage === 'preview' && <section className="space-y-4"><div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => setStage('slides')}>Chỉnh sửa</button><button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={() => void exportDeck()}>{busy ? 'Đang xuất…' : 'Tải PowerPoint (.pptx)'}</button></div>{deck.slides.map((slide, index) => <div key={slide.id} className="aspect-video w-full overflow-hidden rounded-xl border bg-white p-[6%] shadow-sm"><div className="mb-5 h-2 w-20 rounded bg-blue-600"/><h2 className="text-[clamp(1.2rem,3vw,2.5rem)] font-bold">{slide.title}</h2><div className="mt-5 flex gap-6"><p className="flex-1 whitespace-pre-wrap text-[clamp(0.9rem,2vw,1.8rem)] leading-relaxed">{slide.body}</p>{slide.imageDataUrl && <img className="max-h-52 w-1/3 object-contain" src={slide.imageDataUrl} alt="Minh họa"/>}</div><p className="mt-3 text-right text-xs text-slate-500">{index + 1}/{deck.slides.length}</p></div>)}</section>}
    </>}
  </main>;
};
