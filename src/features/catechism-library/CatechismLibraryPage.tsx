import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CUTE_ILLUSTRATIONS } from '@/assets/illustrations';
import { AiGeneratedQuestionDraft, AiQuizConfig, DEFAULT_AI_QUIZ_CONFIG, ExtractedPageResult, RegenerateAction } from '@/types/aiQuiz';
import { QuizWithQuestions } from '@/types/quiz';
import { QuestionFormValues, QuizMetadataFormValues } from '@/utils/validation';
import { computeDefaultDistribution, validateAiDraftQuestion, validateDifficultyDistribution } from '@/features/ai-quiz-generator/aiQuizValidation';
import { generateQuestionsFromContent, getStoredAccessCode, regenerateSingleQuestion, setStoredAccessCode } from '@/features/ai-quiz-generator/aiQuizApiClient';
import { Step3ReviewAndSave } from '@/features/ai-quiz-generator/Step3ReviewAndSave';

interface LessonSummary { id: string; lessonNumber: number; title: string; slideCount: number; reviewStatus: string; reviewWarnings?: string[]; }
interface LessonSlide { number: number; blocks: Array<{ id: string; text: string }>; notes: string[]; status: string; }
interface Lesson extends LessonSummary { sourceFile: string; slides: LessonSlide[]; }
interface Props {
  onBack: () => void;
  onSaveQuiz: (metadata: QuizMetadataFormValues, questions: QuestionFormValues[]) => Promise<QuizWithQuestions>;
  onSaveAndPlay: (metadata: QuizMetadataFormValues, questions: QuestionFormValues[]) => Promise<void>;
}

const DRAFT_KEY = 'catechism-library-draft-v1';

function apiHeaders(): HeadersInit { return { 'x-ai-access-code': getStoredAccessCode() }; }

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: apiHeaders() });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Không thể tải dữ liệu thư viện.');
  return body as T;
}

export function prepareLessonPages(lessons: Lesson[]): ExtractedPageResult[] {
  return lessons.map((lesson, index) => ({
    pageNumber: index + 1,
    lessonTitle: `Bài ${lesson.lessonNumber}: ${lesson.title}`,
    mainSummary: '',
    blocks: lesson.slides.filter(s => s.blocks.length || s.notes.length).map(s => ({
      id: `l${lesson.lessonNumber}-s${s.number}`,
      pageNumber: index + 1,
      kind: 'paragraph' as const,
      text: `Bài ${lesson.lessonNumber}, slide ${s.number}: ${[...s.blocks.map(b => b.text), ...s.notes].join(' ')}`.slice(0, 4000),
      needsReview: false,
    })),
    keyPoints: [], catechismTerms: [], quotes: [], uncertainSegments: [], hasUnreadableParts: false,
  }));
}

export const CatechismLibraryPage: React.FC<Props> = ({ onBack, onSaveQuiz, onSaveAndPlay }) => {
  const [summaries, setSummaries] = useState<LessonSummary[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [lessons, setLessons] = useState<Record<number, Lesson>>({});
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<number[]>([]);
  const [viewing, setViewing] = useState<number | null>(null);
  const [config, setConfig] = useState<AiQuizConfig>({ ...DEFAULT_AI_QUIZ_CONFIG, quizTitle: 'Đố vui Đến Bàn Tiệc Thánh' });
  const [questions, setQuestions] = useState<AiGeneratedQuestionDraft[]>([]);
  const [lessonCounts, setLessonCounts] = useState<Record<number, number>>({});
  const [stage, setStage] = useState<'select' | 'review' | 'config' | 'questions'>('select');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [accessInput, setAccessInput] = useState(getStoredAccessCode());
  const [draftLoaded, setDraftLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
      setEdits(saved.edits || {}); setConfirmed(saved.confirmed || []);
      setQuestions(saved.questions || []); setConfig(saved.config || { ...DEFAULT_AI_QUIZ_CONFIG, quizTitle: 'Đố vui Đến Bàn Tiệc Thánh' });
      setSelected(saved.selected || []); setStage(saved.stage || 'select'); setLessonCounts(saved.lessonCounts || {});
    } catch { /* corrupt local draft is ignored */ }
    setDraftLoaded(true);
  }, []);
  useEffect(() => {
    if (!draftLoaded) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ edits, confirmed, questions, config, selected, stage, lessonCounts })); } catch { /* storage full */ }
  }, [edits, confirmed, questions, config, selected, stage, lessonCounts, draftLoaded]);
  useEffect(() => {
    fetchJson<{ lessons: LessonSummary[] }>('/api/catechism/library')
      .then(data => setSummaries(data.lessons)).catch(e => setError(e.message));
  }, []);
  useEffect(() => {
    if (!draftLoaded || stage === 'select' || !selected.length) return;
    const missing = selected.filter(n => !lessons[n]);
    if (!missing.length) return;
    Promise.all(missing.map(n => fetchJson<Lesson>(`/api/catechism/library?lesson=dbtt-${String(n).padStart(2,'0')}`)))
      .then(loaded => setLessons(prev => Object.fromEntries([...Object.entries(prev), ...loaded.map(l => [l.lessonNumber, l])])))
      .catch(e => setError(e.message));
  }, [draftLoaded, stage, selected, lessons]);

  const selectedLessons = useMemo(() => selected.map(n => lessons[n]).filter((x): x is Lesson => Boolean(x)), [selected, lessons]);
  const editedLessons = useMemo(() => selectedLessons.map(l => ({ ...l, slides: l.slides.map(s => ({ ...s,
    blocks: s.blocks.map(b => ({ ...b, text: edits[`${l.id}:${b.id}`] ?? b.text })) })) })), [selectedLessons, edits]);
  const pages = useMemo(() => prepareLessonPages(editedLessons), [editedLessons]);
  const totalChars = pages.reduce((sum, page) => sum + page.lessonTitle.length + page.blocks.reduce((n,b) => n+b.text.length, 0), 0);
  const distributedCounts = Object.fromEntries(selected.map((n,i) => [n, lessonCounts[n] ?? Math.floor(config.totalQuestions / selected.length) + (i < config.totalQuestions % selected.length ? 1 : 0)])) as Record<number, number>;

  const toggle = (number: number) => setSelected(prev => prev.includes(number) ? prev.filter(n => n !== number) : [...prev, number].sort((a,b) => a-b));
  const startReview = async (selection = selected) => {
    if (selection.length > 30) { setError('Mỗi lượt chỉ chọn tối đa 30 bài.'); return; }
    setError(''); setBusy(true);
    try {
      const missing = selection.filter(n => !lessons[n]);
      const loaded = await Promise.all(missing.map(n => fetchJson<Lesson>(`/api/catechism/library?lesson=dbtt-${String(n).padStart(2,'0')}`)));
      setLessons(prev => Object.fromEntries([...Object.entries(prev), ...loaded.map(l => [l.lessonNumber, l])]));
      setViewing(selection[0]); setStage('review');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể đọc bài học.'); }
    finally { setBusy(false); }
  };
  const generate = async () => {
    setError('');
    const check = validateDifficultyDistribution(config.totalQuestions, config.easyCount, config.mediumCount, config.hardCount);
    if (!check.valid) { setError(check.error || 'Phân bổ độ khó không hợp lệ.'); return; }
    if (selected.reduce((sum,n)=>sum+distributedCounts[n],0) !== config.totalQuestions || selected.some(n=>distributedCounts[n]<0)) { setError('Tổng số câu theo bài phải đúng bằng số câu của đề.'); return; }
    if (totalChars > 60000 || pages.some(p => p.blocks.length > 60)) { setError('Nội dung đã chọn vượt giới hạn 60.000 ký tự. Hãy chọn ít bài hơn cho mỗi lượt.'); return; }
    setBusy(true);
    try {
      const remaining = { easy: config.easyCount, medium: config.mediumCount, hard: config.hardCount };
      const generated: AiGeneratedQuestionDraft[] = [];
      for (const [index, lesson] of editedLessons.entries()) {
        const count = distributedCounts[lesson.lessonNumber];
        if (!count) continue;
        const quota = { easyCount: 0, mediumCount: 0, hardCount: 0 };
        for (let i=0;i<count;i++) {
          const difficulties: Array<keyof typeof remaining> = ['easy', 'medium', 'hard'];
          const next = difficulties.sort((a,b)=>remaining[b]-remaining[a])[0];
          if (remaining[next] <= 0) throw new Error('Phân bổ độ khó không hợp lệ.');
          remaining[next]--;
          if (next === 'easy') quota.easyCount++;
          else if (next === 'medium') quota.mediumCount++;
          else quota.hardCount++;
        }
        const onePage = { ...pages[index], pageNumber: 1, blocks: pages[index].blocks.map(b => ({ ...b, pageNumber: 1 })) };
        const result = await generateQuestionsFromContent({ extractedPages: [onePage], config: { ...config, totalQuestions: count, ...quota, strictness: 'strict_book', difficultyOrder: 'mixed' }, accessCode: getStoredAccessCode() });
        if (!result.sufficientContent || result.questions.length !== count) {
          throw new Error(`Bài ${lesson.lessonNumber}: ${result.insufficientReason || `chỉ tạo được ${result.questions.length}/${count} câu có căn cứ.`}`);
        }
        generated.push(...result.questions.map(q => ({ ...q, sourcePage: index+1 })));
      }
      if (config.difficultyOrder === 'easy_to_hard') {
        const rank = { 'Dễ': 0, 'Trung bình': 1, 'Khó': 2 };
        generated.sort((a,b)=>rank[a.difficulty]-rank[b.difficulty]);
      } else generated.sort(()=>Math.random()-0.5);
      setQuestions(generated); setStage('questions');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể tạo câu hỏi.'); }
    finally { setBusy(false); }
  };
  const regenerate = async (id: string, action: RegenerateAction) => {
    const q = questions.find(item => item.localId === id); if (!q) return;
    setRegenerating(id); setError('');
    try {
      const result = await regenerateSingleQuestion({ extractedPages: pages, currentQuestion: q, action,
        ageGroup: config.recommendedAge, strictness: 'strict_book', defaultCategory: config.category,
        existingQuestionContents: questions.filter(item => item.localId !== id).map(item => item.content), accessCode: getStoredAccessCode() });
      setQuestions(prev => prev.map(item => item.localId === id ? { ...result.question, localId: id } : item));
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể tạo lại câu hỏi.'); }
    finally { setRegenerating(null); }
  };
  const save = async (play: boolean) => {
    setError('');
    const invalid = questions.findIndex(q => !validateAiDraftQuestion(q).valid);
    if (invalid >= 0) { setError(`Câu ${invalid + 1} chưa hợp lệ.`); return; }
    if (!questions.length) { setError('Chưa có câu hỏi để lưu.'); return; }
    const badSource = questions.findIndex(q => q.aiGenerated && !pages.some(p => p.pageNumber === q.sourcePage && p.blocks.some(b => b.id === q.sourceBlockId)));
    if (badSource >= 0) { setError(`Câu ${badSource + 1} chưa có tham chiếu bài và slide hợp lệ.`); return; }
    const unchecked = questions.findIndex(q => q.aiGenerated && !q.evidenceVerified && q.reviewStatus !== 'verified');
    if (unchecked >= 0) { setError(`Câu ${unchecked + 1} cần giáo lý viên kiểm tra đoạn nguồn và đánh dấu đã duyệt.`); return; }
    setSaving(true);
    const metadata: QuizMetadataFormValues = { title: config.quizTitle.trim(), description: `Từ bài ${selected.join(', ')} – Đến Bàn Tiệc Thánh`, category: config.category,
      coverImage: CUTE_ILLUSTRATIONS.jesusGoodShepherd, recommendedAge: config.recommendedAge, difficulty: 'Dễ',
      aiGeneratedMeta: { createdFromAi: true, sourceDocumentNames: selectedLessons.map(l => l.sourceFile), generatedAt: new Date().toISOString() } };
    const payload: QuestionFormValues[] = questions.map(q => ({ content: q.content, optionA: q.optionA, optionB: q.optionB, optionC: q.optionC,
      optionD: q.optionD, correctAnswer: q.correctAnswer, explanation: q.explanation, difficulty: q.difficulty,
      imageUrl: q.imageUrl, bibleVerse: q.bibleVerse, points: q.points, category: q.category,
      aiSource: { sourcePage: q.sourcePage, sourceBlockId: q.sourceBlockId, sourceExcerpt: q.sourceExcerpt,
        reviewStatus: q.reviewStatus, aiGenerated: q.aiGenerated, manuallyEdited: q.manuallyEdited, evidenceVerified: q.evidenceVerified,
        ...(q.sourceBlockId.match(/^l(\d+)-s(\d+)$/) ? { lessonNumber: Number(q.sourceBlockId.match(/^l(\d+)-s/)?.[1]), sourceSlide: Number(q.sourceBlockId.match(/-s(\d+)$/)?.[1]) } : {}) } }));
    try { if (play) await onSaveAndPlay(metadata, payload); else await onSaveQuiz(metadata, payload); localStorage.removeItem(DRAFT_KEY); }
    catch (e) { setError(e instanceof Error ? e.message : 'Không thể lưu bộ câu hỏi.'); }
    finally { setSaving(false); }
  };

  return <main className="mx-auto max-w-5xl p-5 space-y-5 text-slate-900">
    <button onClick={onBack} className="flex items-center gap-2 text-blue-700 font-semibold"><ArrowLeft size={18}/> Quay lại</button>
    <div className="rounded-2xl bg-white border p-5"><h1 className="text-2xl font-bold flex items-center gap-2"><BookOpen/> Thư viện giáo lý</h1><p>Đến Bàn Tiệc Thánh · {summaries.length} bài đã trích xuất</p></div>
    {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-red-800">{error}</div>}
    {error && error.toLowerCase().includes('mã truy cập') && <div className="flex gap-2"><input aria-label="Mã truy cập AI" type="password" value={accessInput} onChange={e=>setAccessInput(e.target.value)} className="border rounded-lg p-2"/><Button onClick={()=>{setStoredAccessCode(accessInput); setError(''); fetchJson<{lessons:LessonSummary[]}>('/api/catechism/library').then(d=>setSummaries(d.lessons)).catch(e=>setError(e.message));}}>Xác nhận mã</Button></div>}
    {stage === 'select' && <><div className="flex gap-2"><Button onClick={()=>setSelected(summaries.filter(l=>l.lessonNumber>=1&&l.lessonNumber<=5).map(l=>l.lessonNumber))}>Chọn bài 1–5</Button><Button variant="outline" onClick={()=>setSelected([])}>Bỏ chọn</Button></div>
      <div className="grid md:grid-cols-2 gap-3">{summaries.map(l=><label key={l.id} className="flex items-center gap-3 rounded-xl bg-white border p-4 cursor-pointer"><input type="checkbox" checked={selected.includes(l.lessonNumber)} onChange={()=>toggle(l.lessonNumber)}/><span className="flex-1"><strong>Bài {l.lessonNumber}: {l.title}</strong><small className="block text-slate-500">{l.slideCount} slide · Cần duyệt nội dung</small>{l.reviewWarnings?.map(w=><small key={w} className="block text-amber-700">{w}</small>)}</span><button type="button" className="text-blue-700 font-semibold" onClick={e=>{e.preventDefault();setSelected([l.lessonNumber]);void startReview([l.lessonNumber]);}}>Xem</button></label>)}</div>
      <Button disabled={!selected.length||busy} onClick={()=>void startReview()}>Xem nội dung {selected.length} bài</Button></>}
    {stage === 'review' && <><Button variant="outline" onClick={()=>setStage('select')}>Chọn lại bài</Button><div className="flex flex-wrap gap-2">{selectedLessons.map(l=><Button key={l.id} variant={viewing===l.lessonNumber?'default':'outline'} onClick={()=>setViewing(l.lessonNumber)}>Bài {l.lessonNumber}{confirmed.includes(l.lessonNumber)?' ✓':''}</Button>)}</div>
      {viewing !== null && lessons[viewing] && <section className="space-y-3"><h2 className="font-bold text-xl">Bài {viewing}: {lessons[viewing].title}</h2>{lessons[viewing].reviewWarnings?.map(w=><p key={w} className="rounded-lg bg-amber-50 p-3 text-amber-800">{w}</p>)}{lessons[viewing].slides.map(s=><article key={s.number} className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Slide {s.number}</h3>{s.blocks.length||s.notes.length ? <>{s.blocks.map(b=><textarea key={b.id} aria-label={`Slide ${s.number} đoạn ${b.id}`} value={edits[`${lessons[viewing].id}:${b.id}`]??b.text} onChange={e=>{setEdits(prev=>({...prev,[`${lessons[viewing].id}:${b.id}`]:e.target.value}));setConfirmed(prev=>prev.filter(n=>n!==viewing));}} className="w-full min-h-20 border rounded-lg p-2 mt-2"/>)}{s.notes.map((n,i)=><p key={i} className="text-sm mt-2">Ghi chú: {n}</p>)}</> : <p className="text-amber-700">Chưa trích xuất được nội dung</p>}</article>)}<Button onClick={()=>setConfirmed(prev=>Array.from(new Set([...prev,viewing])))}><CheckCircle2 size={16}/> Xác nhận bài {viewing}</Button></section>}
      <Button disabled={selected.some(n=>!confirmed.includes(n))} onClick={()=>setStage('config')}>Tiếp tục thiết lập đề</Button></>}
    {stage === 'config' && <section className="rounded-xl border bg-white p-5 space-y-4"><h2 className="text-xl font-bold">Thiết lập đề</h2><p>Bài {selected.join(', ')} · {totalChars.toLocaleString('vi-VN')} ký tự nguồn</p><label className="block">Tên bộ câu hỏi<input value={config.quizTitle} onChange={e=>setConfig({...config,quizTitle:e.target.value})} className="block w-full border rounded-lg p-2"/></label><label className="block">Số câu hỏi<select value={[5,10,15,20,30].includes(config.totalQuestions)?config.totalQuestions:'custom'} onChange={e=>{const n=e.target.value==='custom'?1:Number(e.target.value);setLessonCounts({});setConfig({...config,totalQuestions:n,...computeDefaultDistribution(n)});}} className="block border rounded-lg p-2">{[5,10,15,20,30].map(n=><option key={n} value={n}>{n}</option>)}<option value="custom">Tùy chỉnh</option></select><input aria-label="Số câu tùy chỉnh" type="number" min={1} max={30} value={config.totalQuestions} onChange={e=>{const n=Number(e.target.value);setLessonCounts({});setConfig({...config,totalQuestions:n,...computeDefaultDistribution(n)});}} className="mt-2 border rounded-lg p-2 w-24"/></label><div className="grid grid-cols-3 gap-3">{([['easyCount','Dễ'],['mediumCount','Trung bình'],['hardCount','Khó']] as const).map(([key,label])=><label key={key}>{label}<input type="number" min={0} max={30} value={config[key]} onChange={e=>setConfig({...config,[key]:Number(e.target.value)})} className="block border rounded-lg p-2 w-full"/></label>)}</div><div><h3 className="font-semibold">Số câu theo bài</h3><div className="flex flex-wrap gap-3">{selected.map(n=><label key={n}>Bài {n}<input type="number" min={0} max={30} value={distributedCounts[n]} onChange={e=>setLessonCounts(prev=>({...prev,[n]:Number(e.target.value)}))} className="block border rounded-lg p-2 w-24"/></label>)}</div></div><label>Thứ tự câu hỏi<select value={config.difficultyOrder} onChange={e=>setConfig({...config,difficultyOrder:e.target.value as AiQuizConfig['difficultyOrder']})} className="block border rounded-lg p-2"><option value="easy_to_hard">Dễ đến khó</option><option value="mixed">Trộn câu hỏi</option></select></label><div><Button disabled={busy||!config.quizTitle.trim()} onClick={generate}><Sparkles size={16}/> {busy?'Đang tạo...':'Tạo đề bằng AI'}</Button></div></section>}
    {stage === 'questions' && <><Step3ReviewAndSave config={config} questions={questions} extractedPages={pages} uploadedPages={[]} regeneratingId={regenerating} isSaving={saving} saveError={error||null} onChangeQuestions={setQuestions} onRequestRegenerate={regenerate} onBackToStep2={()=>setStage('config')} onSaveQuiz={()=>save(false)} onSaveAndPlay={()=>save(true)}/></>}
  </main>;
};
