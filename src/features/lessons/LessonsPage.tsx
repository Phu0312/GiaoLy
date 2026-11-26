import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  Eye,
  MoreHorizontal,
  Plus,
  Presentation,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Clapperboard,
} from 'lucide-react';
import { Lesson, BOOKS, createEmptyLesson } from '@/types/lesson';
import { lessonService } from '@/services/lessonService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PopoverMenu } from '@/components/ui/popover-menu';
import { StorybookOrnament } from '@/components/FaithDecorations';

const DRAFT_PREFIX = 'lesson-draft-v1:';
const sectionNames = [
  'Thông tin',
  'Lời Chúa',
  'Ý chính',
  'Bài học',
  'Thơ',
  'Cầu nguyện',
  'Thực hành',
  'Hình ảnh',
] as const;
type Section = (typeof sectionNames)[number];

const statusNames: Record<Lesson['status'], string> = {
  draft: 'Bản nháp',
  completed: 'Đã hoàn thành',
  approved: 'Đã duyệt',
};

const statusVariants: Record<Lesson['status'], 'neutral' | 'warning' | 'success'> = {
  draft: 'neutral',
  completed: 'warning',
  approved: 'success',
};

const fieldClass = 'sb-input';
const buttonClass =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DECBB2] bg-[#FFFCF7] px-3.5 py-2 text-sm font-semibold text-[#4A382B] hover:bg-[#F5E9D5]/80 disabled:opacity-50 transition-colors';

function isEntered(lesson: Lesson, section: Section): boolean {
  switch (section) {
    case 'Thông tin':
      return Boolean(lesson.title && lesson.number);
    case 'Lời Chúa':
      return Boolean(lesson.scripture || lesson.scriptureReference);
    case 'Ý chính':
      return lesson.keyPoints.some(Boolean);
    case 'Bài học':
      return lesson.qa.some((q) => Boolean(q.question || q.answer));
    case 'Thơ':
      return Boolean(lesson.poem);
    case 'Cầu nguyện':
      return Boolean(lesson.prayer);
    case 'Thực hành':
      return Boolean(lesson.practice);
    case 'Hình ảnh':
      return Boolean(lesson.imageDataUrl);
  }
}

function downloadJson(
  lessons: Lesson[],
  filename = `bai-hoc-${new Date().toISOString().slice(0, 10)}.json`
) {
  const blob = new Blob(
    [JSON.stringify({ format: 'little-faith-lessons-v1', lessons }, null, 2)],
    { type: 'application/json;charset=utf-8' }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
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
            answer:
              'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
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
        notes:
          'Ghi chú riêng dành cho giáo lý viên (không đưa vào câu hỏi AI hay slide PowerPoint).',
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

interface Props {
  onGenerateQuestions: (lessons: Lesson[]) => void;
  onOpenSlides?: (lessons: Lesson[]) => void;
  onOpenVideo?: (lesson: Lesson) => void;
  createRequest?: number;
  onCreateHandled?: () => void;
}

export const LessonsPage: React.FC<Props> = ({
  onGenerateQuestions,
  onOpenSlides,
  onOpenVideo,
  createRequest = 0,
  onCreateHandled,
}) => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [section, setSection] = useState<Section>('Thông tin');
  const [preview, setPreview] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState('');
  const [bookId, setBookId] = useState<string>(BOOKS[0].id);
  const [saveState, setSaveState] = useState<
    'saved' | 'saving' | 'draft' | 'error'
  >('saved');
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
        if (value?.id && !found.some((item) => item.id === value.id)) {
          found.push(value);
        }
      } catch {
        /* ignore invalid draft */
      }
    }
    setRecoverableDrafts(found);
  };

  const refresh = async () => setLessons(await lessonService.list());
  useEffect(() => {
    void refresh().catch((e) => setError(String(e)));
    refreshDrafts();
  }, []);

  const open = (lesson: Lesson, fromDraft = false) => {
    const draft = fromDraft
      ? null
      : localStorage.getItem(DRAFT_PREFIX + lesson.id);
    let value = lesson;
    let restored = fromDraft;
    if (draft) {
      try {
        const parsed = JSON.parse(draft) as Lesson;
        if (
          parsed.id === lesson.id &&
          window.confirm('Có bản nháp chưa lưu. Khôi phục bản nháp?')
        ) {
          value = parsed;
          restored = true;
        }
      } catch {
        /* invalid draft */
      }
    }
    saveSeq.current++;
    versions.current.set(value.id, value.updatedAt);
    setEditing(value);
    setSection('Thông tin');
    setPreview(false);
    setSaveState(
      restored
        ? value.title.trim() && value.number.trim()
          ? 'saving'
          : 'draft'
        : value.title && value.number
          ? 'saved'
          : 'draft'
    );
    setError('');
  };

  useEffect(() => {
    if (createRequest > 0) {
      open(createEmptyLesson());
      onCreateHandled?.();
    }
  }, [createRequest]);

  const update = (patch: Partial<Lesson>) => {
    if (!editing) return;
    const next = { ...editing, ...patch };
    setEditing(next);
    setSaveState(next.title.trim() && next.number.trim() ? 'saving' : 'draft');
    setError('');
    try {
      localStorage.setItem(DRAFT_PREFIX + next.id, JSON.stringify(next));
    } catch {
      setError(
        'Không thể lưu bản nháp trên trình duyệt. Vui lòng xuất bản sao lưu.'
      );
      setSaveState('error');
    }
  };

  useEffect(() => {
    if (!editing || saveState !== 'saving') return;
    const seq = ++saveSeq.current;
    if (!editing.title.trim() || !editing.number.trim()) return;
    const timer = window.setTimeout(() => {
      saveQueue.current = saveQueue.current
        .catch(() => {})
        .then(async () => {
          try {
            const toSave = {
              ...editing,
              updatedAt:
                versions.current.get(editing.id) ?? editing.updatedAt,
            };
            const saved = await lessonService.save(toSave);
            versions.current.set(saved.id, saved.updatedAt);
            if (seq !== saveSeq.current) return;
            setEditing(saved);
            setSaveState('saved');
            localStorage.removeItem(DRAFT_PREFIX + saved.id);
            refreshDrafts();
            await refresh();
          } catch (e) {
            if (seq === saveSeq.current) {
              setSaveState('error');
              setError(
                e instanceof Error ? e.message : 'Lỗi lưu bài học.'
              );
            }
          }
        });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [editing, saveState]);

  useEffect(() => {
    if (
      saveState !== 'saving' &&
      saveState !== 'draft' &&
      saveState !== 'error'
    )
      return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  const close = () => {
    if (
      saveState === 'saving' ||
      saveState === 'draft' ||
      saveState === 'error'
    ) {
      if (
        !window.confirm(
          'Bản thay đổi chưa được lưu vào thư viện. Bản nháp vẫn còn trên trình duyệt. Rời trình soạn thảo?'
        )
      )
        return;
    }
    saveSeq.current++;
    setEditing(null);
    refreshDrafts();
    void refresh();
  };

  const visible = useMemo(
    () =>
      lessons.filter(
        (lesson) =>
          lesson.bookId === bookId &&
          (!grade || lesson.grade === grade) &&
          `${lesson.number} ${lesson.title}`
            .toLocaleLowerCase('vi')
            .includes(search.toLocaleLowerCase('vi'))
      ),
    [lessons, bookId, grade, search]
  );
  const selectedLessons = lessons.filter((lesson) =>
    selected.includes(lesson.id)
  );

  const importFile = async (file: File) => {
    try {
      const payload = JSON.parse(await file.text());
      if (
        payload.format !== 'little-faith-lessons-v1' ||
        !Array.isArray(payload.lessons)
      )
        throw new Error('File sao lưu bài học không hợp lệ.');
      if (
        !window.confirm(
          `Nhập ${payload.lessons.length} bài học? Bài trùng ID sẽ được lưu thành bản sao.`
        )
      )
        return;
      for (const raw of payload.lessons as Partial<Lesson>[]) {
        if (
          !raw ||
          typeof raw.title !== 'string' ||
          typeof raw.number !== 'string' ||
          !Array.isArray(raw.qa) ||
          !Array.isArray(raw.keyPoints)
        )
          throw new Error('Dữ liệu bài học bị thiếu trường bắt buộc.');
        const validBookId = BOOKS.some((b) => b.id === raw.bookId)
          ? raw.bookId!
          : BOOKS[0].id;
        const validStatus: Lesson['status'] =
          raw.status === 'completed' || raw.status === 'approved'
            ? raw.status
            : 'draft';
        const now = new Date().toISOString();
        const lesson: Lesson = {
          id: crypto.randomUUID(),
          bookId: validBookId,
          grade: typeof raw.grade === 'string' ? raw.grade : '',
          number: raw.number,
          title: raw.title,
          pages: typeof raw.pages === 'string' ? raw.pages : '',
          scripture: typeof raw.scripture === 'string' ? raw.scripture : '',
          scriptureReference:
            typeof raw.scriptureReference === 'string'
              ? raw.scriptureReference
              : '',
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
          imageDataUrl:
            typeof raw.imageDataUrl === 'string' ? raw.imageDataUrl : '',
          status: validStatus,
          createdAt:
            typeof raw.createdAt === 'string' && raw.createdAt
              ? raw.createdAt
              : now,
          updatedAt: now,
        };
        await lessonService.save(lesson);
      }
      await refresh();
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không thể nhập bài học.');
    }
  };

  /* 8-SECTION LESSON EDITOR */
  if (editing) {
    const done = sectionNames.filter((name) => isEntered(editing, name)).length;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5D5BE] pb-4">
          <button type="button" className={buttonClass} onClick={close}>
            <ArrowLeft className="h-4 w-4" />
            Thư viện
          </button>

          <div className="flex items-center gap-3">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                saveState === 'error'
                  ? 'bg-[#EFCBD1]/60 text-[#7A222E] border-[#DDA8B1]'
                  : saveState === 'saved'
                    ? 'bg-[#C7D9B7]/60 text-[#284A24] border-[#A7C192]'
                    : 'bg-[#F5E9D5] text-[#5B4636] border-[#DFCCB2]'
              }`}
            >
              {saveState === 'saved' && <Check className="w-3.5 h-3.5" />}
              {saveState === 'saving'
                ? 'Đang lưu…'
                : saveState === 'draft'
                  ? 'Đã lưu bản nháp trên trình duyệt'
                  : saveState === 'error'
                    ? 'Lỗi lưu'
                    : 'Đã lưu'}
            </span>

            <button
              type="button"
              className={buttonClass}
              onClick={() => setPreview(!preview)}
            >
              <Eye className="h-4 w-4 text-[#9A7438]" />
              {preview ? 'Chỉnh sửa' : 'Xem bài học'}
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3.5 text-sm font-medium text-[#7A222E]"
          >
            {error}
          </p>
        )}

        {preview ? (
          <LessonPreview lesson={editing} />
        ) : (
          <div className="grid gap-5 md:grid-cols-[240px_1fr]">
            {/* Left 8-Section Navigation */}
            <aside className="self-start sb-card p-3.5 md:sticky md:top-20">
              <div className="px-2 pb-2.5">
                <p className="text-xs font-semibold text-[#5B4636]">
                  {done}/8 phần đã nhập
                </p>
                <progress
                  className="mt-1.5 h-2 w-full overflow-hidden rounded-full accent-[#5B4636]"
                  max={8}
                  value={done}
                  aria-label="Tiến độ bài học"
                />
              </div>

              <div className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
                {sectionNames.map((name, idx) => {
                  const active = name === section;
                  const completed = isEntered(editing, name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-current={active ? 'step' : undefined}
                      onClick={() => setSection(name)}
                      className={`shrink-0 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs sm:text-sm md:w-full transition-colors ${
                        active
                          ? 'bg-[#F5E9D5] font-bold text-[#3D2C1E] border border-[#DECAB0]'
                          : 'text-[#5B4636] hover:bg-[#F5E9D5]/50'
                      }`}
                    >
                      <span>
                        {idx + 1}. {name}
                      </span>
                      <span
                        aria-label={completed ? 'Đã nhập' : 'Chưa nhập'}
                        className={
                          completed ? 'text-[#3B6E45] font-bold' : 'text-[#B59F88]'
                        }
                      >
                        {completed ? '✓' : '○'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Active Section Content */}
            <section className="min-h-[400px] sb-card p-5 sm:p-6">
              <h1 className="sb-h1 mb-5">{section}</h1>

              {section === 'Thông tin' && (
                <div className="space-y-4">
                  <Field label="Bộ sách">
                    <select
                      className={fieldClass}
                      value={editing.bookId}
                      onChange={(e) => update({ bookId: e.target.value })}
                    >
                      {BOOKS.map((book) => (
                        <option key={book.id} value={book.id}>
                          {book.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Khối giáo lý">
                      <input
                        className={fieldClass}
                        placeholder="Ví dụ: Rước lễ"
                        value={editing.grade}
                        onChange={(e) => update({ grade: e.target.value })}
                      />
                    </Field>
                    <Field label="Số bài *">
                      <input
                        className={fieldClass}
                        placeholder="Ví dụ: 21"
                        value={editing.number}
                        onChange={(e) => update({ number: e.target.value })}
                      />
                    </Field>
                    <Field label="Trang sách">
                      <input
                        className={fieldClass}
                        placeholder="Ví dụ: 82-84"
                        value={editing.pages}
                        onChange={(e) => update({ pages: e.target.value })}
                      />
                    </Field>
                  </div>

                  <Field label="Tên bài *">
                    <input
                      className={fieldClass}
                      placeholder="Nhập tiêu đề bài học..."
                      value={editing.title}
                      onChange={(e) => update({ title: e.target.value })}
                    />
                  </Field>

                  <Field label="Trạng thái">
                    <select
                      className={fieldClass}
                      value={editing.status}
                      onChange={(e) =>
                        update({ status: e.target.value as Lesson['status'] })
                      }
                    >
                      {Object.entries(statusNames).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Ghi chú riêng cho giáo lý viên">
                    <textarea
                      className={fieldClass}
                      rows={3}
                      placeholder="Ghi chú cá nhân (không đưa vào câu hỏi AI hoặc slide PowerPoint)..."
                      value={editing.notes}
                      onChange={(e) => update({ notes: e.target.value })}
                    />
                  </Field>
                </div>
              )}

              {section === 'Lời Chúa' && (
                <div className="space-y-4">
                  <Field label="Nội dung Lời Chúa">
                    <textarea
                      className={fieldClass}
                      rows={7}
                      placeholder="Nhập nguyên văn đoạn Lời Chúa..."
                      value={editing.scripture}
                      onChange={(e) => update({ scripture: e.target.value })}
                    />
                  </Field>
                  <Field label="Trích dẫn Kinh Thánh">
                    <input
                      className={fieldClass}
                      placeholder="Ví dụ: Xh 20, 7"
                      value={editing.scriptureReference}
                      onChange={(e) =>
                        update({ scriptureReference: e.target.value })
                      }
                    />
                  </Field>
                </div>
              )}

              {section === 'Ý chính' && (
                <div className="space-y-3">
                  {editing.keyPoints.map((point, index) => (
                    <div key={index} className="flex gap-2 items-start">
                      <textarea
                        aria-label={`Ý chính ${index + 1}`}
                        className={fieldClass}
                        rows={3}
                        placeholder={`Ý chính ${index + 1}...`}
                        value={point}
                        onChange={(e) =>
                          update({
                            keyPoints: editing.keyPoints.map((p, i) =>
                              i === index ? e.target.value : p
                            ),
                          })
                        }
                      />
                      <ItemActions
                        index={index}
                        count={editing.keyPoints.length}
                        onMove={(to) =>
                          update({
                            keyPoints: move(editing.keyPoints, index, to),
                          })
                        }
                        onDelete={() =>
                          update({
                            keyPoints: editing.keyPoints.filter(
                              (_, i) => i !== index
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() =>
                      update({ keyPoints: [...editing.keyPoints, ''] })
                    }
                  >
                    + Thêm ý
                  </button>
                </div>
              )}

              {section === 'Bài học' && (
                <div className="space-y-4">
                  {editing.qa.map((item, index) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE]/65 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-sm text-[#3D2C1E]">
                          Cặp hỏi đáp {index + 1}
                        </strong>
                        <ItemActions
                          index={index}
                          count={editing.qa.length}
                          onMove={(to) =>
                            update({ qa: move(editing.qa, index, to) })
                          }
                          onDelete={() =>
                            update({
                              qa: editing.qa.filter((q) => q.id !== item.id),
                            })
                          }
                          onDuplicate={() =>
                            update({
                              qa: [
                                ...editing.qa.slice(0, index + 1),
                                { ...item, id: crypto.randomUUID() },
                                ...editing.qa.slice(index + 1),
                              ],
                            })
                          }
                        />
                      </div>
                      <Field label="Số câu">
                        <input
                          className={fieldClass}
                          placeholder="Ví dụ: 078"
                          value={item.number}
                          onChange={(e) =>
                            update({
                              qa: editing.qa.map((q) =>
                                q.id === item.id
                                  ? { ...q, number: e.target.value }
                                  : q
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="H. Câu hỏi">
                        <textarea
                          className={fieldClass}
                          rows={2}
                          value={item.question}
                          onChange={(e) =>
                            update({
                              qa: editing.qa.map((q) =>
                                q.id === item.id
                                  ? { ...q, question: e.target.value }
                                  : q
                              ),
                            })
                          }
                        />
                      </Field>
                      <Field label="T. Trả lời">
                        <textarea
                          className={fieldClass}
                          rows={4}
                          value={item.answer}
                          onChange={(e) =>
                            update({
                              qa: editing.qa.map((q) =>
                                q.id === item.id
                                  ? { ...q, answer: e.target.value }
                                  : q
                              ),
                            })
                          }
                        />
                      </Field>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={buttonClass}
                    onClick={() =>
                      update({
                        qa: [
                          ...editing.qa,
                          {
                            id: crypto.randomUUID(),
                            number: '',
                            question: '',
                            answer: '',
                          },
                        ],
                      })
                    }
                  >
                    + Thêm câu hỏi
                  </button>
                </div>
              )}

              {(['Thơ', 'Cầu nguyện', 'Thực hành'] as const).includes(
                section as 'Thơ' | 'Cầu nguyện' | 'Thực hành'
              ) && (
                <Field label={`Nội dung ${section.toLowerCase()}`}>
                  <textarea
                    className={fieldClass}
                    rows={12}
                    value={
                      section === 'Thơ'
                        ? editing.poem
                        : section === 'Cầu nguyện'
                          ? editing.prayer
                          : editing.practice
                    }
                    onChange={(e) =>
                      update(
                        section === 'Thơ'
                          ? { poem: e.target.value }
                          : section === 'Cầu nguyện'
                            ? { prayer: e.target.value }
                            : { practice: e.target.value }
                      )
                    }
                  />
                </Field>
              )}

              {section === 'Hình ảnh' && (
                <div className="space-y-4">
                  <Field label="Tải ảnh minh họa bài học (JPG, PNG, WebP tối đa 2 MB)">
                    <input
                      aria-label="Chọn hình minh họa"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="block w-full text-sm text-[#5B4636] file:mr-3 file:rounded-lg file:border file:border-[#DECBB2] file:bg-[#F5E9D5] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#3D2C1E]"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (
                          !['image/jpeg', 'image/png', 'image/webp'].includes(
                            file.type
                          ) ||
                          file.size > 2_000_000
                        ) {
                          setError('Chỉ nhận JPG, PNG, WebP tối đa 2 MB.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () =>
                          update({ imageDataUrl: String(reader.result) });
                        reader.readAsDataURL(file);
                      }}
                    />
                  </Field>
                  {editing.imageDataUrl && (
                    <div className="space-y-3">
                      <img
                        src={editing.imageDataUrl}
                        alt="Minh họa bài học"
                        className="max-h-72 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-2 object-contain"
                      />
                      <button
                        type="button"
                        className={buttonClass}
                        onClick={() => update({ imageDataUrl: '' })}
                      >
                        Xóa ảnh
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    );
  }

  /* LESSON LIBRARY LIST */
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5D5BE] pb-4">
        <div>
          <h1 className="sb-h1">Thư viện bài học</h1>
          <p className="mt-1 text-sm text-[#7A6352]">
            Lưu trữ nội dung sách giáo lý để tạo câu hỏi và bài trình chiếu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <PopoverMenu
            align="right"
            menuClassName="w-60 p-2"
            trigger={
              <Button type="button" variant="outline" size="default">
                <MoreHorizontal className="w-4 h-4" />
                Tệp & Bản nháp
              </Button>
            }
          >
            {(closeMenu) => (
              <div className="space-y-1 text-xs font-semibold text-[#4A382B]">
                {onOpenSlides && (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      onOpenSlides([]);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-[#F5E9D5] text-left"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#9A7438]" />
                    Bản nháp PowerPoint
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    downloadLessonTemplateJson();
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <Download className="w-3.5 h-3.5 text-[#3B6E45]" />
                  Tải JSON mẫu bài học
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    importRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-[#F5E9D5] text-left"
                >
                  <Upload className="w-3.5 h-3.5 text-[#5B4636]" />
                  Nhập bài học JSON
                </button>
                <button
                  type="button"
                  disabled={!lessons.length}
                  onClick={() => {
                    closeMenu();
                    downloadJson(lessons);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-[#F5E9D5] text-left disabled:opacity-45"
                >
                  <Download className="w-3.5 h-3.5 text-[#5B4636]" />
                  Xuất bài học JSON
                </button>
              </div>
            )}
          </PopoverMenu>

          <Button
            type="button"
            variant="default"
            size="default"
            onClick={() => open(createEmptyLesson())}
          >
            <Plus className="h-4 w-4 text-[#F5DE9B]" />
            Tạo bài học
          </Button>
        </div>
        <input
          ref={importRef}
          hidden
          type="file"
          accept="application/json,.json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = '';
          }}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3.5 text-sm font-medium text-[#7A222E]"
        >
          {error}
        </p>
      )}

      {/* Draft Recovery */}
      {recoverableDrafts.length > 0 && (
        <div className="rounded-2xl border border-[#DFC06B] bg-[#F5DE9B]/45 p-4">
          <p className="text-sm font-bold text-[#5C4112]">Bản nháp chưa lưu</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recoverableDrafts.map((draft) => (
              <button
                key={draft.id}
                type="button"
                className={buttonClass}
                onClick={() => open(draft, true)}
              >
                {draft.title || `Bài ${draft.number || 'mới'}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-4">
          <select
            aria-label="Bộ sách"
            className={fieldClass}
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
          >
            {BOOKS.map((book) => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
          </select>
        </div>
        <div className="relative sm:col-span-5">
          <Search className="w-4 h-4 text-[#9A8573] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            aria-label="Tìm bài học"
            className={`${fieldClass} pl-9`}
            placeholder="Tìm số bài hoặc tên bài học…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Lọc khối"
            className={fieldClass}
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
          >
            <option value="">Mọi khối</option>
            {[...new Set(lessons.map((l) => l.grade).filter(Boolean))].map(
              (value) => (
                <option key={value}>{value}</option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Selected Lessons Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E5D5BE] bg-[#F5E9D5]/55 px-4 py-2.5">
        <span className="text-xs sm:text-sm font-medium text-[#5B4636]">
          {selectedLessons.length > 0
            ? `Đã chọn ${selectedLessons.length} bài học`
            : 'Tích chọn bài học để tạo câu hỏi, PowerPoint hoặc video'}
        </span>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="pastelBlue"
            size="sm"
            disabled={!selectedLessons.length}
            onClick={() => onGenerateQuestions(selectedLessons)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tạo câu hỏi bằng AI ({selectedLessons.length})
          </Button>
          {onOpenSlides && (
            <Button
              type="button"
              variant="gold"
              size="sm"
              disabled={!selectedLessons.length}
              onClick={() => onOpenSlides(selectedLessons)}
            >
              <Presentation className="h-3.5 w-3.5" />
              Tạo PowerPoint ({selectedLessons.length})
            </Button>
          )}
          {onOpenVideo && (
            <Button type="button" variant="outline" size="sm" disabled={selectedLessons.length !== 1} onClick={() => onOpenVideo(selectedLessons[0])}>
              <Clapperboard className="h-3.5 w-3.5" />
              Tạo video bài học
            </Button>
          )}
        </div>
      </div>

      {/* Lesson List */}
      {visible.length === 0 ? (
        <div className="sb-card p-10 text-center text-[#7A6352]">
          <BookOpen className="mx-auto mb-3 h-7 w-7 text-[#9A7438]" />
          <p className="font-serif text-base font-bold text-[#3D2C1E]">
            Chưa có bài học trong bộ sách này
          </p>
          <p className="mt-1 text-sm">
            Nhấn &ldquo;Tạo bài học&rdquo; hoặc nhập từ tệp JSON mẫu để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="sb-card overflow-visible">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5D5BE] bg-[#F5E9D5]/60 text-xs uppercase tracking-wider text-[#6D5645]">
              <tr>
                <th className="p-3 w-12">Chọn</th>
                <th className="p-3">Bài học</th>
                <th className="hidden sm:table-cell p-3">Khối</th>
                <th className="hidden md:table-cell p-3">Trạng thái</th>
                <th className="hidden md:table-cell p-3">Cập nhật</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D2]">
              {visible.map((lesson) => (
                <tr
                  key={lesson.id}
                  className="hover:bg-[#F5E9D5]/30 transition-colors"
                >
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Chọn bài ${lesson.number}`}
                      checked={selected.includes(lesson.id)}
                      className="h-4 w-4 rounded accent-[#5B4636]"
                      onChange={() =>
                        setSelected((ids) =>
                          ids.includes(lesson.id)
                            ? ids.filter((id) => id !== lesson.id)
                            : [...ids, lesson.id]
                        )
                      }
                    />
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => open(lesson)}
                      className="font-semibold text-[#3D2C1E] hover:text-[#9A7438] text-left"
                    >
                      Bài {lesson.number}: {lesson.title}
                    </button>
                  </td>
                  <td className="hidden sm:table-cell p-3 text-[#6D5645]">
                    {lesson.grade || '—'}
                  </td>
                  <td className="hidden md:table-cell p-3">
                    <Badge variant={statusVariants[lesson.status]}>
                      {statusNames[lesson.status]}
                    </Badge>
                  </td>
                  <td className="hidden md:table-cell p-3 text-[#7A6352]">
                    {new Date(lesson.updatedAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="p-3 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => open(lesson)}
                      >
                        Sửa
                      </Button>

                      <PopoverMenu
                        align="right"
                        trigger={
                          <button
                            type="button"
                            aria-label={`Thao tác bài ${lesson.number}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-[#5B4636] hover:bg-[#F5E9D5]"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        }
                      >
                        {(closeMenu) => (
                          <div className="space-y-0.5 text-xs font-medium text-[#4A382B]">
                            <button
                              type="button"
                              onClick={() => {
                                closeMenu();
                                onGenerateQuestions([lesson]);
                              }}
                              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#234354]" />
                              Tạo câu hỏi AI
                            </button>
                            {onOpenSlides && (
                              <button
                                type="button"
                                onClick={() => {
                                  closeMenu();
                                  onOpenSlides([lesson]);
                                }}
                                className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                              >
                                <Presentation className="w-3.5 h-3.5 text-[#9A7438]" />
                                Tạo PowerPoint
                              </button>
                            )}
                            {onOpenVideo && (
                              <button type="button" onClick={() => { closeMenu(); onOpenVideo(lesson); }} className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left">
                                <Clapperboard className="w-3.5 h-3.5 text-[#5B4636]" /> Tạo video bài học
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                closeMenu();
                                await lessonService.duplicate(lesson);
                                await refresh();
                              }}
                              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-[#F5E9D5] text-left"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#5B4636]" />
                              Nhân bản
                            </button>
                            <div className="my-1 border-t border-[#EFE3D2]" />
                            <button
                              type="button"
                              onClick={async () => {
                                closeMenu();
                                if (
                                  window.confirm(
                                    `Xóa bài ${lesson.number}: ${lesson.title}?`
                                  )
                                ) {
                                  await lessonService.delete(lesson.id);
                                  setSelected((ids) =>
                                    ids.filter((id) => id !== lesson.id)
                                  );
                                  await refresh();
                                }
                              }}
                              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-[#A63434] hover:bg-[#EFCBD1]/40 text-left"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Xóa bài học
                            </button>
                          </div>
                        )}
                      </PopoverMenu>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <label className="block space-y-1.5 text-sm font-semibold text-[#4A382B]">
    <span>{label}</span>
    {children}
  </label>
);

function move<T>(items: T[], from: number, to: number): T[] {
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const ItemActions: React.FC<{
  index: number;
  count: number;
  onMove: (to: number) => void;
  onDelete: () => void;
  onDuplicate?: () => void;
}> = ({ index, count, onMove, onDelete, onDuplicate }) => (
  <div className="flex shrink-0 gap-1">
    <button
      type="button"
      title="Lên"
      disabled={index === 0}
      onClick={() => onMove(index - 1)}
      className="h-7 w-7 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-xs font-bold text-[#5B4636] hover:bg-[#F5E9D5] disabled:opacity-40"
    >
      ↑
    </button>
    <button
      type="button"
      title="Xuống"
      disabled={index === count - 1}
      onClick={() => onMove(index + 1)}
      className="h-7 w-7 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-xs font-bold text-[#5B4636] hover:bg-[#F5E9D5] disabled:opacity-40"
    >
      ↓
    </button>
    {onDuplicate && (
      <button
        type="button"
        title="Nhân bản"
        onClick={onDuplicate}
        className="h-7 w-7 rounded-lg border border-[#DECBB2] bg-[#FFFCF7] text-xs font-bold text-[#5B4636] hover:bg-[#F5E9D5]"
      >
        ⧉
      </button>
    )}
    <button
      type="button"
      title="Xóa"
      onClick={onDelete}
      className="h-7 w-7 rounded-lg border border-[#DDA8B1] bg-[#FFFCF7] text-xs font-bold text-[#A63434] hover:bg-[#EFCBD1]/40"
    >
      ×
    </button>
  </div>
);

const LessonPreview: React.FC<{ lesson: Lesson }> = ({ lesson }) => (
  <article className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-[#DFC9A8] bg-[#FFFCF7] p-6 sm:p-9 leading-relaxed shadow-storybook">
    <header className="text-center space-y-2 border-b border-[#EFE3D2] pb-5">
      <StorybookOrnament />
      <p className="text-xs font-semibold uppercase tracking-wider text-[#9A7438]">
        {BOOKS.find((book) => book.id === lesson.bookId)?.name} ·{' '}
        {statusNames[lesson.status]}
      </p>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2C1E]">
        Bài {lesson.number}: {lesson.title}
      </h1>
      {lesson.pages && (
        <p className="text-xs text-[#7A6352]">Trang {lesson.pages}</p>
      )}
    </header>

    {lesson.imageDataUrl && (
      <img
        src={lesson.imageDataUrl}
        alt="Minh họa bài học"
        className="mx-auto max-h-80 rounded-2xl border border-[#E5D5BE] object-contain"
      />
    )}

    {(lesson.scripture || lesson.scriptureReference) && (
      <section className="rounded-2xl border border-[#DFC9A8] bg-[#F5E9D5]/65 p-5 space-y-2">
        <h2 className="font-serif text-base font-bold text-[#5B4636]">
          Lời Chúa
        </h2>
        <p className="whitespace-pre-wrap italic text-[#3D2C1E]">
          {lesson.scripture}
        </p>
        {lesson.scriptureReference && (
          <p className="text-right text-xs font-bold text-[#9A7438]">
            {lesson.scriptureReference}
          </p>
        )}
      </section>
    )}

    {lesson.keyPoints.some(Boolean) && (
      <section className="space-y-2">
        <h2 className="font-serif text-lg font-bold text-[#3D2C1E]">Ý chính</h2>
        <ul className="list-disc list-inside space-y-1.5 text-sm text-[#4A382B]">
          {lesson.keyPoints.filter(Boolean).map((point, i) => (
            <li key={i} className="whitespace-pre-wrap">
              {point}
            </li>
          ))}
        </ul>
      </section>
    )}

    {lesson.qa.length > 0 && (
      <section className="space-y-3">
        <h2 className="font-serif text-lg font-bold text-[#3D2C1E]">
          Bài học – Hỏi đáp
        </h2>
        {lesson.qa.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-[#EFE3D2] bg-[#FFF9EE]/70 p-4 space-y-1.5"
          >
            <p className="font-semibold text-[#3D2C1E]">
              <strong>{item.number ? `${item.number}. ` : ''}H.</strong>{' '}
              {item.question}
            </p>
            <p className="whitespace-pre-wrap text-[#5B4636]">
              <strong className="text-[#3B6E45]">T.</strong> {item.answer}
            </p>
          </div>
        ))}
      </section>
    )}

    {lesson.poem && (
      <section className="space-y-1.5">
        <h2 className="font-serif text-lg font-bold text-[#3D2C1E]">Thơ</h2>
        <p className="whitespace-pre-wrap italic text-[#4A382B]">
          {lesson.poem}
        </p>
      </section>
    )}

    {lesson.prayer && (
      <section className="space-y-1.5">
        <h2 className="font-serif text-lg font-bold text-[#3D2C1E]">
          Cầu nguyện
        </h2>
        <p className="whitespace-pre-wrap text-[#4A382B]">{lesson.prayer}</p>
      </section>
    )}

    {lesson.practice && (
      <section className="rounded-2xl border border-[#A9C295] bg-[#C7D9B7]/35 p-4 space-y-1">
        <h2 className="font-serif text-base font-bold text-[#284A24]">
          Thực hành
        </h2>
        <p className="whitespace-pre-wrap text-sm text-[#294726]">
          {lesson.practice}
        </p>
      </section>
    )}
  </article>
);
