import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Plus, ArrowLeft, Eye, Download, Upload, Sparkles } from 'lucide-react';
import { Lesson, BOOKS, createEmptyLesson } from '@/types/lesson';
import { lessonService } from '@/services/lessonService';

const DRAFT_PREFIX = 'lesson-draft-v1:';
const sectionNames = ['Thông tin', 'Lời Chúa', 'Ý chính', 'Bài học', 'Thơ', 'Cầu nguyện', 'Thực hành', 'Hình ảnh'] as const;
type Section = typeof sectionNames[number];
const statusNames = { draft: 'Bản nháp', completed: 'Đã hoàn thành', approved: 'Đã duyệt' };
const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none';
const buttonClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';

function isEntered(lesson: Lesson, section: Section): boolean {
  switch (section) {
    case 'Thông tin': return Boolean(lesson.title && lesson.number);
    case 'Lời Chúa': return Boolean(lesson.scripture || lesson.scriptureReference);
    case 'Ý chính': return lesson.keyPoints.some(Boolean);
    case 'Bài học': return lesson.qa.some((q) => Boolean(q.question || q.answer));
    case 'Thơ': return Boolean(lesson.poem);
    case 'Cầu nguyện': return Boolean(lesson.prayer);
    case 'Thực hành': return Boolean(lesson.practice);
    case 'Hình ảnh': return Boolean(lesson.imageDataUrl);
  }
}

function downloadJson(lessons: Lesson[], filename = `bai-hoc-${new Date().toISOString().slice(0, 10)}.json`) {
  const blob = new Blob([JSON.stringify({ format: 'little-faith-lessons-v1', lessons }, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  URL.revokeObjectURL(url);
}

function downloadLessonTemplateJson() {
  const now = new Date().toISOString();
  const samplePayload = {
    format: 'little-faith-lessons-v1',
    exportedAt: now,
    _fieldGuide: {
      bookIdOptions: BOOKS.map((b) => ({ id: b.id, name: b.name })),
      statusOptions: [
        { id: 'draft', label: 'Bản nháp' },
        { id: 'completed', label: 'Đã hoàn thành' },
        { id: 'approved', label: 'Đã duyệt' },
      ],
      gradeExamples: ['Khai tâm', 'Rước lễ', 'Thêm sức', 'Sống đạo'],
      requiredFields: ['number', 'title', 'keyPoints', 'qa'],
      optionalFields: [
        'id',
        'bookId',
        'grade',
        'pages',
        'scripture',
        'scriptureReference',
        'poem',
        'prayer',
        'practice',
        'notes',
        'imageDataUrl',
        'status',
        'createdAt',
        'updatedAt',
      ],
    },
    lessons: [
      {
        id: 'mau-bai-21',
        bookId: 'den-ban-tiec-thanh',
        grade: 'Rước lễ',
        number: '21',
        title: 'Điều răn thứ hai: Tôn kính Danh Thiên Chúa',
        pages: '82-84',
        scripture:
          '“Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng, vì Đức Chúa không dung tha kẻ dùng Danh Người một cách bất xứng.”',
        scriptureReference: 'Xh 20, 7',
        keyPoints: [
          'Tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
          'Ý nghĩa tên thánh khi lãnh nhận bí tích Rửa Tội.',
        ],
        qa: [
          {
            id: 'qa-078',
            number: '078',
            question: 'Điều răn thứ hai dạy chúng ta sự gì?',
            answer: 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
          },
          {
            id: 'qa-079',
            number: '079',
            question: 'Chúng ta phải tôn kính Danh Chúa thế nào?',
            answer: 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
          },
          {
            id: 'qa-080',
            number: '080',
            question: 'Việc nhận tên thánh rửa tội, có ý nghĩa gì?',
            answer:
              'Việc nhận tên thánh rửa tội, có hai ý nghĩa này:\n- Một là được chính thức có tên trong Hội Thánh.\n- Hai là ta có ý xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài.',
          },
          {
            id: 'qa-077',
            number: '077',
            question: 'Việc nào tôn thờ Thiên Chúa hoàn hảo nhất?',
            answer:
              'Thánh Lễ là việc tôn thờ Thiên Chúa hoàn hảo nhất, vì nhờ đó chúng ta kết hợp với hy lễ của Đức Kitô.',
          },
        ],
        poem: 'Kính Danh Thiên Chúa là Cha,\nCha đà sáng tạo hằng ban ơn lành.\nTuyên xưng khởi sự mỗi ngày,\nCũng như mọi việc trong ngày và đêm.\nCầu xin vị thánh mang tên,\nGiúp ta sống tốt ca khen danh Ngài.',
        prayer:
          'Lạy Chúa, “Danh Chúa đáng ca tụng và tôn vinh muôn đời”. Xin cho chúng con yêu mến và tuyên xưng Danh Thánh Chúa bằng cuộc sống lành thánh của con, để mọi người nhận biết Chúa là Đấng Thánh.',
        practice:
          'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
        notes: 'Ghi chú riêng dành cho giáo lý viên (không đưa vào câu hỏi AI hay slide PowerPoint).',
        imageDataUrl: '',
        status: 'approved',
        createdAt: now,
        updatedAt: now,
      } satisfies Lesson,
    ],
  };
  const blob = new Blob([JSON.stringify(samplePayload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mau-bai-hoc-giao-ly.json';
  link.click();
  URL.revokeObjectURL(url);
}

interface Props { onGenerateQuestions: (lessons: Lesson[]) => void; onOpenSlides?: (lessons: Lesson[]) => void; createRequest?: number; onCreateHandled?: () => void; }

export const LessonsPage: React.FC<Props> = ({ onGenerateQuestions, onOpenSlides, createRequest = 0, onCreateHandled }) => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [section, setSection] = useState<Section>('Thông tin');
  const [preview, setPreview] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState('');
  const [bookId, setBookId] = useState<string>(BOOKS[0].id);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'draft' | 'error'>('saved');
  const [error, setError] = useState('');
  const saveSeq = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const versions = useRef(new Map<string, string>());
  const importRef = useRef<HTMLInputElement>(null);
  const [recoverableDrafts, setRecoverableDrafts] = useState<Lesson[]>([]);

  const refreshDrafts = () => {
    const found: Lesson[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(DRAFT_PREFIX)) continue;
      try {
        const value = JSON.parse(localStorage.getItem(key) || '') as Lesson;
        if (value?.id && !found.some((item) => item.id === value.id)) found.push(value);
      } catch { /* ignore invalid draft */ }
    }
    setRecoverableDrafts(found);
  };

  const refresh = async () => setLessons(await lessonService.list());
  useEffect(() => { void refresh().catch((e) => setError(String(e))); refreshDrafts(); }, []);

  const open = (lesson: Lesson, fromDraft = false) => {
    const draft = fromDraft ? null : localStorage.getItem(DRAFT_PREFIX + lesson.id);
    let value = lesson;
    let restored = fromDraft;
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as Lesson;
        if (parsed.id === lesson.id && window.confirm('Có bản nháp chưa lưu. Khôi phục bản nháp?')) { value = parsed; restored = true; }
      } catch { /* invalid draft */ }
    }
    saveSeq.current++;
    versions.current.set(value.id, value.updatedAt);
    setEditing(value); setSection('Thông tin'); setPreview(false);
    setSaveState(restored ? (value.title.trim() && value.number.trim() ? 'saving' : 'draft') : value.title && value.number ? 'saved' : 'draft'); setError('');
  };

  useEffect(() => { if (createRequest > 0) { open(createEmptyLesson()); onCreateHandled?.(); } }, [createRequest]);

  const update = (patch: Partial<Lesson>) => {
    if (!editing) return;
    const next = { ...editing, ...patch };
    setEditing(next); setSaveState(next.title.trim() && next.number.trim() ? 'saving' : 'draft'); setError('');
    try { localStorage.setItem(DRAFT_PREFIX + next.id, JSON.stringify(next)); }
    catch { setError('Không thể lưu bản nháp trên trình duyệt. Vui lòng xuất bản sao lưu.'); setSaveState('error'); }
  };

  useEffect(() => {
    if (!editing || saveState !== 'saving') return;
    const seq = ++saveSeq.current;
    if (!editing.title.trim() || !editing.number.trim()) return;
    const timer = window.setTimeout(() => {
      saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
        try {
          const toSave = { ...editing, updatedAt: versions.current.get(editing.id) ?? editing.updatedAt };
          const saved = await lessonService.save(toSave);
          versions.current.set(saved.id, saved.updatedAt);
          if (seq !== saveSeq.current) return;
          setEditing(saved); setSaveState('saved');
          localStorage.removeItem(DRAFT_PREFIX + saved.id);
          refreshDrafts();
          await refresh();
        } catch (e) {
          if (seq === saveSeq.current) { setSaveState('error'); setError(e instanceof Error ? e.message : 'Lỗi lưu bài học.'); }
        }
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [editing, saveState]);

  useEffect(() => {
    if (saveState !== 'saving' && saveState !== 'draft' && saveState !== 'error') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  const close = () => {
    if (saveState === 'saving' || saveState === 'draft' || saveState === 'error') {
      if (!window.confirm('Bản thay đổi chưa được lưu vào thư viện. Bản nháp vẫn còn trên trình duyệt. Rời trình soạn thảo?')) return;
    }
    saveSeq.current++;
    setEditing(null); refreshDrafts(); void refresh();
  };

  const visible = useMemo(() => lessons.filter((lesson) => lesson.bookId === bookId && (!grade || lesson.grade === grade) &&
    `${lesson.number} ${lesson.title}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))), [lessons, bookId, grade, search]);
  const selectedLessons = lessons.filter((lesson) => selected.includes(lesson.id));

  const importFile = async (file: File) => {
    try {
      const payload = JSON.parse(await file.text());
      if (payload.format !== 'little-faith-lessons-v1' || !Array.isArray(payload.lessons)) throw new Error('File sao lưu bài học không hợp lệ.');
      if (!window.confirm(`Nhập ${payload.lessons.length} bài học? Bài trùng ID sẽ được lưu thành bản sao.`)) return;
      for (const raw of payload.lessons as Partial<Lesson>[]) {
        if (!raw || typeof raw.title !== 'string' || typeof raw.number !== 'string' || !Array.isArray(raw.qa) || !Array.isArray(raw.keyPoints)) throw new Error('Dữ liệu bài học bị thiếu trường bắt buộc.');
        const validBookId = BOOKS.some((b) => b.id === raw.bookId) ? raw.bookId! : BOOKS[0].id;
        const validStatus: Lesson['status'] =
          raw.status === 'completed' || raw.status === 'approved' ? raw.status : 'draft';
        const now = new Date().toISOString();
        const lesson: Lesson = {
          id: crypto.randomUUID(),
          bookId: validBookId,
          grade: typeof raw.grade === 'string' ? raw.grade : '',
          number: raw.number,
          title: raw.title,
          pages: typeof raw.pages === 'string' ? raw.pages : '',
          scripture: typeof raw.scripture === 'string' ? raw.scripture : '',
          scriptureReference: typeof raw.scriptureReference === 'string' ? raw.scriptureReference : '',
          keyPoints: raw.keyPoints.map((kp) => String(kp ?? '')),
          qa: raw.qa.map((q) => ({
            id: crypto.randomUUID(),
            number: typeof q?.number === 'string' ? q.number : '',
            question: typeof q?.question === 'string' ? q.question : '',
            answer: typeof q?.answer === 'string' ? q.answer : '',
          })),
          poem: typeof raw.poem === 'string' ? raw.poem : '',
          prayer: typeof raw.prayer === 'string' ? raw.prayer : '',
          practice: typeof raw.practice === 'string' ? raw.practice : '',
          notes: typeof raw.notes === 'string' ? raw.notes : '',
          imageDataUrl: typeof raw.imageDataUrl === 'string' ? raw.imageDataUrl : '',
          status: validStatus,
          createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
          updatedAt: now,
        };
        await lessonService.save(lesson);
      }
      await refresh(); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Không thể nhập bài học.'); }
  };

  if (editing) {
    const done = sectionNames.filter((name) => isEntered(editing, name)).length;
    return <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className={buttonClass} onClick={close}><ArrowLeft className="inline h-4 w-4"/> Thư viện</button>
        <div className="flex items-center gap-3"><span role="status" className={saveState === 'error' ? 'text-red-700' : 'text-slate-600'}>{saveState === 'saving' ? 'Đang lưu…' : saveState === 'draft' ? 'Đã lưu bản nháp trên trình duyệt' : saveState === 'error' ? 'Lỗi lưu' : 'Đã lưu'}</span>
          <button className={buttonClass} onClick={() => setPreview(!preview)}><Eye className="inline h-4 w-4"/> {preview ? 'Chỉnh sửa' : 'Xem bài học'}</button></div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {preview ? <LessonPreview lesson={editing}/> : <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <aside className="self-start rounded-xl border bg-white p-3 md:sticky md:top-20"><p className="px-2 pb-2 text-xs sm:text-sm font-semibold">{done}/8 phần đã nhập</p><progress className="mb-2.5 w-full accent-blue-600" max={8} value={done} aria-label="Tiến độ bài học"/>
          <div className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">{sectionNames.map((name) => <button key={name} aria-current={name === section ? 'step' : undefined} className={`shrink-0 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-sm md:w-full ${name === section ? 'bg-blue-50 font-semibold text-blue-800' : 'hover:bg-slate-50'}`} onClick={() => setSection(name)}><span>{name}</span><span aria-label={isEntered(editing, name) ? 'Đã nhập' : 'Chưa nhập'}>{isEntered(editing, name) ? '✓' : '○'}</span></button>)}</div></aside>
        <section className="min-h-[380px] rounded-xl border bg-white p-4 sm:p-5"><h1 className="mb-4 text-lg sm:text-xl font-bold">{section}</h1>
          {section === 'Thông tin' && <div className="space-y-4">
            <Field label="Bộ sách"><select className={fieldClass} value={editing.bookId} onChange={(e) => update({ bookId: e.target.value })}>{BOOKS.map((book) => <option key={book.id} value={book.id}>{book.name}</option>)}</select></Field>
            <div className="grid gap-4 sm:grid-cols-3"><Field label="Khối giáo lý"><input className={fieldClass} value={editing.grade} onChange={(e) => update({ grade: e.target.value })}/></Field><Field label="Số bài *"><input className={fieldClass} value={editing.number} onChange={(e) => update({ number: e.target.value })}/></Field><Field label="Trang sách"><input className={fieldClass} value={editing.pages} onChange={(e) => update({ pages: e.target.value })}/></Field></div>
            <Field label="Tên bài *"><input className={fieldClass} value={editing.title} onChange={(e) => update({ title: e.target.value })}/></Field>
            <Field label="Ghi chú riêng"><textarea className={fieldClass} rows={4} value={editing.notes} onChange={(e) => update({ notes: e.target.value })}/></Field>
            <Field label="Trạng thái"><select className={fieldClass} value={editing.status} onChange={(e) => update({ status: e.target.value as Lesson['status'] })}>{Object.entries(statusNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></Field>
          </div>}
          {section === 'Lời Chúa' && <div className="space-y-4"><Field label="Nội dung Lời Chúa"><textarea className={fieldClass} rows={8} value={editing.scripture} onChange={(e) => update({ scripture: e.target.value })}/></Field><Field label="Trích dẫn Kinh Thánh"><input className={fieldClass} value={editing.scriptureReference} onChange={(e) => update({ scriptureReference: e.target.value })}/></Field></div>}
          {section === 'Ý chính' && <div className="space-y-3">{editing.keyPoints.map((point, index) => <div key={index} className="flex gap-2"><textarea aria-label={`Ý chính ${index + 1}`} className={fieldClass} rows={3} value={point} onChange={(e) => update({ keyPoints: editing.keyPoints.map((p, i) => i === index ? e.target.value : p) })}/><ItemActions index={index} count={editing.keyPoints.length} onMove={(to) => update({ keyPoints: move(editing.keyPoints, index, to) })} onDelete={() => update({ keyPoints: editing.keyPoints.filter((_, i) => i !== index) })}/></div>)}<button className={buttonClass} onClick={() => update({ keyPoints: [...editing.keyPoints, ''] })}>+ Thêm ý</button></div>}
          {section === 'Bài học' && <div className="space-y-4">{editing.qa.map((item, index) => <div key={item.id} className="rounded-lg border p-4 space-y-3"><div className="flex items-center justify-between"><strong>Cặp hỏi đáp {index + 1}</strong><ItemActions index={index} count={editing.qa.length} onMove={(to) => update({ qa: move(editing.qa, index, to) })} onDelete={() => update({ qa: editing.qa.filter((q) => q.id !== item.id) })} onDuplicate={() => update({ qa: [...editing.qa.slice(0, index + 1), { ...item, id: crypto.randomUUID() }, ...editing.qa.slice(index + 1)] })}/></div>
            <Field label="Số câu"><input className={fieldClass} value={item.number} onChange={(e) => update({ qa: editing.qa.map((q) => q.id === item.id ? { ...q, number: e.target.value } : q) })}/></Field>
            <Field label="H. Câu hỏi"><textarea className={fieldClass} rows={3} value={item.question} onChange={(e) => update({ qa: editing.qa.map((q) => q.id === item.id ? { ...q, question: e.target.value } : q) })}/></Field>
            <Field label="T. Trả lời"><textarea className={fieldClass} rows={4} value={item.answer} onChange={(e) => update({ qa: editing.qa.map((q) => q.id === item.id ? { ...q, answer: e.target.value } : q) })}/></Field></div>)}<button className={buttonClass} onClick={() => update({ qa: [...editing.qa, { id: crypto.randomUUID(), number: '', question: '', answer: '' }] })}>+ Thêm câu hỏi</button></div>}
          {(['Thơ', 'Cầu nguyện', 'Thực hành'] as const).includes(section as 'Thơ' | 'Cầu nguyện' | 'Thực hành') && <textarea className={fieldClass} rows={15} value={section === 'Thơ' ? editing.poem : section === 'Cầu nguyện' ? editing.prayer : editing.practice} onChange={(e) => update(section === 'Thơ' ? { poem: e.target.value } : section === 'Cầu nguyện' ? { prayer: e.target.value } : { practice: e.target.value })}/>}
          {section === 'Hình ảnh' && <div className="space-y-4"><input aria-label="Chọn hình minh họa" type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2_000_000) { setError('Chỉ nhận JPG, PNG, WebP tối đa 2 MB.'); return; } const reader = new FileReader(); reader.onload = () => update({ imageDataUrl: String(reader.result) }); reader.readAsDataURL(file); }}/>{editing.imageDataUrl && <><img src={editing.imageDataUrl} alt="Minh họa bài học" className="max-h-72 rounded-lg object-contain"/><button className={buttonClass} onClick={() => update({ imageDataUrl: '' })}>Xóa ảnh</button></>}</div>}
        </section></div>}
    </div>;
  }

  return <div className="space-y-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold">Thư viện bài học</h1><p className="text-sm text-slate-600">Nhập và lưu nội dung giáo lý theo cấu trúc sách.</p></div><button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white" onClick={() => open(createEmptyLesson())}><Plus className="inline h-4 w-4"/> Tạo bài học</button></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
    {recoverableDrafts.length > 0 && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold">Bản nháp chưa lưu</p><div className="mt-2 flex flex-wrap gap-2">{recoverableDrafts.map((draft) => <button key={draft.id} className={buttonClass} onClick={() => open(draft, true)}>{draft.title || `Bài ${draft.number || 'mới'}`}</button>)}</div></div>}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"><select aria-label="Bộ sách" className={fieldClass} value={bookId} onChange={(e) => setBookId(e.target.value)}>{BOOKS.map((book) => <option key={book.id} value={book.id}>{book.name}</option>)}</select><input aria-label="Tìm bài học" className={fieldClass} placeholder="Tìm số hoặc tên bài…" value={search} onChange={(e) => setSearch(e.target.value)}/><select aria-label="Lọc khối" className={fieldClass} value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">Mọi khối</option>{[...new Set(lessons.map((l) => l.grade).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}</select></div>
    <div className="flex flex-wrap gap-2"><button className={buttonClass} disabled={!selectedLessons.length} onClick={() => onGenerateQuestions(selectedLessons)}><Sparkles className="inline h-4 w-4 text-blue-600"/> Tạo câu hỏi bằng AI ({selectedLessons.length})</button>{onOpenSlides && <><button className={buttonClass} disabled={!selectedLessons.length} onClick={() => onOpenSlides(selectedLessons)}>Tạo PowerPoint ({selectedLessons.length})</button><button className={buttonClass} onClick={() => onOpenSlides([])}>Bản nháp PowerPoint</button></>}<button className={buttonClass} onClick={downloadLessonTemplateJson}><Download className="inline h-4 w-4 text-emerald-600"/> Tải JSON mẫu</button><button className={buttonClass} onClick={() => importRef.current?.click()}><Upload className="inline h-4 w-4"/> Nhập bài học JSON</button><button className={buttonClass} disabled={!lessons.length} onClick={() => downloadJson(lessons)}><Download className="inline h-4 w-4"/> Xuất bài học JSON</button><input ref={importRef} hidden type="file" accept="application/json,.json" onChange={(e) => { const file = e.target.files?.[0]; if (file) void importFile(file); e.target.value = ''; }}/></div>
    {visible.length === 0 ? <div className="rounded-xl border bg-white p-10 text-center text-slate-600"><BookOpen className="mx-auto mb-3"/> Chưa có bài học trong bộ sách này.</div> : <div className="overflow-x-auto rounded-xl border bg-white"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50"><tr><th className="p-2.5 sm:p-3">Chọn</th><th className="p-2.5 sm:p-3">Bài</th><th className="hidden sm:table-cell p-3">Khối</th><th className="hidden md:table-cell p-3">Trạng thái</th><th className="hidden md:table-cell p-3">Cập nhật</th><th className="p-2.5 sm:p-3">Thao tác</th></tr></thead><tbody>{visible.map((lesson) => <tr key={lesson.id} className="border-b last:border-0"><td className="p-2.5 sm:p-3"><input type="checkbox" aria-label={`Chọn bài ${lesson.number}`} checked={selected.includes(lesson.id)} onChange={() => setSelected((ids) => ids.includes(lesson.id) ? ids.filter((id) => id !== lesson.id) : [...ids, lesson.id])}/></td><td className="p-2.5 sm:p-3 font-semibold">Bài {lesson.number}: {lesson.title}</td><td className="hidden sm:table-cell p-3">{lesson.grade || '—'}</td><td className="hidden md:table-cell p-3">{statusNames[lesson.status]}</td><td className="hidden md:table-cell p-3">{new Date(lesson.updatedAt).toLocaleDateString('vi-VN')}</td><td className="p-2.5 sm:p-3 whitespace-nowrap"><div className="flex gap-2.5"><button className="font-medium text-blue-700 hover:underline" onClick={() => open(lesson)}>Sửa / Xem</button><button className="hover:underline" onClick={async () => { await lessonService.duplicate(lesson); await refresh(); }}>Nhân bản</button><button className="text-red-700 hover:underline" onClick={async () => { if (window.confirm(`Xóa bài ${lesson.number}: ${lesson.title}?`)) { await lessonService.delete(lesson.id); setSelected((ids) => ids.filter((id) => id !== lesson.id)); await refresh(); } }}>Xóa</button></div></td></tr>)}</tbody></table></div>}
  </div>;
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => <label className="block space-y-1 text-sm font-medium text-slate-700"><span>{label}</span>{children}</label>;
function move<T>(items: T[], from: number, to: number): T[] { const copy = [...items]; const [item] = copy.splice(from, 1); copy.splice(to, 0, item); return copy; }
const ItemActions: React.FC<{ index: number; count: number; onMove: (to: number) => void; onDelete: () => void; onDuplicate?: () => void }> = ({ index, count, onMove, onDelete, onDuplicate }) => <div className="flex shrink-0 gap-1"><button title="Lên" disabled={index === 0} onClick={() => onMove(index - 1)}>↑</button><button title="Xuống" disabled={index === count - 1} onClick={() => onMove(index + 1)}>↓</button>{onDuplicate && <button title="Nhân bản" onClick={onDuplicate}>⧉</button>}<button title="Xóa" className="text-red-700" onClick={onDelete}>×</button></div>;

const LessonPreview: React.FC<{ lesson: Lesson }> = ({ lesson }) => <article className="mx-auto max-w-3xl space-y-6 rounded-xl border bg-white p-6 leading-relaxed"><header><p className="text-sm text-slate-500">{BOOKS.find((book) => book.id === lesson.bookId)?.name} · {statusNames[lesson.status]}</p><h1 className="text-2xl font-bold">Bài {lesson.number}: {lesson.title}</h1>{lesson.pages && <p>Trang {lesson.pages}</p>}</header>{lesson.imageDataUrl && <img src={lesson.imageDataUrl} alt="Minh họa bài học" className="max-h-80 rounded-lg object-contain"/>}{(lesson.scripture || lesson.scriptureReference) && <section><h2 className="font-bold">Lời Chúa</h2><p className="whitespace-pre-wrap">{lesson.scripture}</p><p className="italic">{lesson.scriptureReference}</p></section>}{lesson.keyPoints.length > 0 && <section><h2 className="font-bold">Ý chính</h2>{lesson.keyPoints.map((point, i) => <p key={i} className="whitespace-pre-wrap">{point}</p>)}</section>}{lesson.qa.length > 0 && <section><h2 className="font-bold">Bài học – Hỏi đáp</h2>{lesson.qa.map((item) => <div key={item.id} className="mb-3"><p><strong>{item.number}. H.</strong> {item.question}</p><p><strong>T.</strong> {item.answer}</p></div>)}</section>}{lesson.poem && <section><h2 className="font-bold">Thơ</h2><p className="whitespace-pre-wrap">{lesson.poem}</p></section>}{lesson.prayer && <section><h2 className="font-bold">Cầu nguyện</h2><p className="whitespace-pre-wrap">{lesson.prayer}</p></section>}{lesson.practice && <section><h2 className="font-bold">Thực hành</h2><p className="whitespace-pre-wrap">{lesson.practice}</p></section>}</article>;
