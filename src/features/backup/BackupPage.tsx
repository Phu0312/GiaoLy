import React, { useRef, useState } from 'react';
import { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION, BackupPreview, FullBackup, createFullBackup, downloadFullBackup, importFullBackup, parseFullBackup, previewBackup } from '@/services/backupService';

function downloadBackupTemplate(): void {
  const now = new Date().toISOString();
  const template: FullBackup = {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now,
    collections: {
      lessons: [
        {
          id: 'lesson-mau-21',
          bookId: 'den-ban-tiec-thanh',
          grade: 'Rước lễ',
          number: '21',
          title: 'Điều răn thứ hai: Tôn kính Danh Thiên Chúa',
          pages: '82-84',
          scripture: '“Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng, vì Đức Chúa không dung tha kẻ dùng Danh Người một cách bất xứng.”',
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
          ],
          poem: 'Kính Danh Thiên Chúa là Cha,\nCha đà sáng tạo hằng ban ơn lành.',
          prayer: 'Lạy Chúa, xin cho chúng con luôn yêu mến và tôn vinh Danh Thánh Chúa.',
          practice: 'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
          notes: 'Ghi chú riêng cho giáo lý viên.',
          imageDataUrl: '',
          status: 'approved',
          createdAt: now,
          updatedAt: now,
        },
      ],
      quizzes: [
        {
          id: 'quiz-mau-21',
          title: 'Đố vui Bài 21: Tôn kính Danh Thiên Chúa',
          description: 'Bộ câu hỏi mẫu trong file sao lưu toàn bộ.',
          category: 'Mười Điều Răn',
          coverImage: '',
          recommendedAge: '8–9 tuổi (Rước lễ)',
          difficulty: 'Dễ',
          questionCount: 1,
          isSample: false,
          aiGeneratedMeta: {
            createdFromAi: false,
            sourceDocumentNames: ['Bài 21: Điều răn thứ hai: Tôn kính Danh Thiên Chúa'],
            modelUsed: 'manual-template',
            generatedAt: now,
          },
          createdAt: now,
          updatedAt: now,
        },
      ],
      questions: [
        {
          id: 'question-mau-1',
          quizId: 'quiz-mau-21',
          orderIndex: 0,
          content: 'Điều răn thứ hai dạy chúng ta sự gì?',
          imageUrl: '',
          optionA: 'Tôn kính Danh Thiên Chúa',
          optionB: 'Giữ ngày Chúa Nhật',
          optionC: 'Thảo kính cha mẹ',
          optionD: 'Không làm chứng dối',
          correctAnswer: 'A',
          explanation: 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
          bibleVerse: 'Xh 20, 7',
          difficulty: 'Dễ',
          points: 10,
          category: 'Mười Điều Răn',
          aiSource: {
            lessonNumber: 21,
            sourceSlide: 1,
            sourcePage: 1,
            sourceBlockId: 'l1-b3',
            sourceExcerpt: 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
            reviewStatus: 'verified',
            aiGenerated: false,
            manuallyEdited: false,
            evidenceVerified: true,
          },
          createdAt: now,
          updatedAt: now,
        },
      ],
      slideDecks: [
        {
          id: 'slide-deck-mau-21',
          title: 'Bài trình chiếu Bài 21',
          lessonIds: ['lesson-mau-21'],
          sourceVersions: { 'lesson-mau-21': now },
          style: 'bright',
          slideCount: 3,
          outlineApproved: true,
          outline: [
            { title: 'Lời Chúa Xh 20,7', purpose: 'Giới thiệu Lời Chúa', sourceLessonId: 'lesson-mau-21' },
            { title: 'Ý nghĩa Điều răn thứ hai', purpose: 'Hiểu bổn phận tôn kính Danh Chúa', sourceLessonId: 'lesson-mau-21' },
            { title: 'Thực hành mỗi ngày', purpose: 'Nghiêm trang khi vào nhà thờ', sourceLessonId: 'lesson-mau-21' },
          ],
          slides: [
            {
              id: 'slide-1',
              title: 'Lời Chúa Xh 20,7',
              body: 'Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt: 'Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng',
              imageDataUrl: '',
            },
            {
              id: 'slide-2',
              title: 'Ý nghĩa Điều răn thứ hai',
              body: 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt: 'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
              imageDataUrl: '',
            },
            {
              id: 'slide-3',
              title: 'Thực hành mỗi ngày',
              body: 'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt: 'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
              imageDataUrl: '',
            },
          ],
          createdAt: now,
          updatedAt: now,
        },
      ],
      customCategories: [
        {
          id: 'cat-mau-1',
          name: 'Giáo lý Rước lễ',
          createdAt: now,
        },
      ],
      gameSessions: [],
      aiDrafts: [],
      kvStore: [],
    },
    localDrafts: {},
  };
  const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mau-sao-luu-day-du-v5.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const labels: Record<keyof BackupPreview['counts'], string> = {
  lessons: 'Bài học', quizzes: 'Bộ câu hỏi', questions: 'Câu hỏi', slideDecks: 'Bản nháp PowerPoint',
  gameSessions: 'Phiên chơi cũ', aiDrafts: 'Bản nháp AI', customCategories: 'Danh mục', kvStore: 'Cấu hình',
};

export const BackupPage: React.FC<{ onBack: () => void; onImported: () => void }> = ({ onBack, onImported }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<FullBackup | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const readFile = async (file: File) => {
    setError(''); setSuccess(''); setBusy(true);
    try {
      if (file.size > 50_000_000) throw new Error('File sao lưu vượt quá 50 MB.');
      const parsed = parseFullBackup(await file.text());
      setBackup(parsed); setPreview(await previewBackup(parsed));
    } catch (e) { setBackup(null); setPreview(null); setError(e instanceof Error ? e.message : 'Không đọc được file sao lưu.'); }
    finally { setBusy(false); }
  };

  const importData = async () => {
    if (!backup || !preview || busy) return;
    const message = mode === 'replace'
      ? 'Thay thế toàn bộ dữ liệu local bằng bản sao lưu này? Dữ liệu hiện có sẽ bị xóa sau khi import thành công. Hãy xuất bản sao lưu hiện tại trước.'
      : 'Nhập gộp dữ liệu? Các bản ghi trùng ID sẽ được giữ nguyên ở trình duyệt hiện tại.';
    if (!window.confirm(message)) return;
    setBusy(true); setError('');
    try { await importFullBackup(backup, mode); setSuccess('Đã nhập dữ liệu.'); onImported(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Không thể nhập bản sao lưu. Dữ liệu hiện có được giữ nguyên.'); }
    finally { setBusy(false); }
  };

  return <main className="mx-auto max-w-3xl space-y-5 p-5 text-slate-900">
    <button className="text-sm font-semibold text-blue-700" onClick={onBack}>← Quay lại</button>
    <div><h1 className="text-2xl font-bold">Sao lưu dữ liệu</h1><p className="mt-1 text-sm text-slate-600">Dữ liệu nằm trên trình duyệt này. Hãy tải bản sao lưu JSON về máy định kỳ.</p></div>
    <section className="rounded-xl border bg-white p-5 space-y-3"><h2 className="text-lg font-bold">Xuất bản sao lưu</h2><p className="text-sm text-slate-600">Bao gồm bài học, bộ câu hỏi, bản nháp PowerPoint, phiên chơi cũ và ảnh lưu dạng dữ liệu trong bài học.</p><div className="flex flex-wrap gap-2"><button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={async () => { setBusy(true); setError(''); try { downloadFullBackup(await createFullBackup()); } catch (e) { setError(e instanceof Error ? e.message : 'Không xuất được dữ liệu.'); } finally { setBusy(false); } }}>Tải bản sao lưu JSON</button><button type="button" disabled={busy} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50" onClick={downloadBackupTemplate}>Tải JSON mẫu sao lưu</button></div></section>
    <section className="rounded-xl border bg-white p-5 space-y-4"><h2 className="text-lg font-bold">Nhập bản sao lưu</h2><input ref={fileRef} type="file" accept=".json,application/json" aria-label="Chọn file sao lưu" onChange={(e) => { const file = e.target.files?.[0]; if (file) void readFile(file); }} />
      {preview && <div className="space-y-3"><p className="text-sm font-semibold">Xem trước file · {new Date(backup!.exportedAt).toLocaleString('vi-VN')} · schema v{backup!.schemaVersion}</p><div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{Object.entries(preview.counts).map(([name, count]) => <div key={name} className="rounded-lg bg-slate-50 p-2"><strong>{labels[name as keyof typeof labels]}</strong><p>{count} bản ghi · {preview.collisions[name as keyof typeof labels]} trùng ID</p></div>)}</div><p className="text-sm text-slate-600">{preview.localDraftCount} bản nháp/phiên cục bộ. Ảnh được giữ nguyên nếu đã nằm trong dữ liệu JSON.</p>
        <fieldset className="space-y-2 text-sm"><legend className="font-semibold">Cách nhập</legend><label className="flex gap-2"><input type="radio" name="backup-mode" checked={mode === 'merge'} onChange={() => setMode('merge')}/>Nhập gộp: giữ bản ghi hiện có khi trùng ID</label><label className="flex gap-2"><input type="radio" name="backup-mode" checked={mode === 'replace'} onChange={() => setMode('replace')}/>Thay thế: dùng đúng dữ liệu trong file sau khi xác nhận</label></fieldset>
        <button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={() => void importData()}>{busy ? 'Đang nhập…' : 'Nhập dữ liệu'}</button></div>}
    </section>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{success && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
  </main>;
};
