import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import {
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  BackupPreview,
  FullBackup,
  createFullBackup,
  downloadFullBackup,
  importFullBackup,
  parseFullBackup,
  previewBackup,
} from '@/services/backupService';
import { Button } from '@/components/ui/button';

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
          ],
          poem: 'Kính Danh Thiên Chúa là Cha,\nCha đà sáng tạo hằng ban ơn lành.',
          prayer:
            'Lạy Chúa, xin cho chúng con luôn yêu mến và tôn vinh Danh Thánh Chúa.',
          practice:
            'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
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
            sourceDocumentNames: [
              'Bài 21: Điều răn thứ hai: Tôn kính Danh Thiên Chúa',
            ],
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
          explanation:
            'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa vì Danh Người là Thánh.',
          bibleVerse: 'Xh 20, 7',
          difficulty: 'Dễ',
          points: 10,
          category: 'Mười Điều Răn',
          aiSource: {
            lessonNumber: 21,
            sourceSlide: 1,
            sourcePage: 1,
            sourceBlockId: 'l1-b3',
            sourceExcerpt:
              'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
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
            {
              title: 'Lời Chúa Xh 20,7',
              purpose: 'Giới thiệu Lời Chúa',
              sourceLessonId: 'lesson-mau-21',
            },
            {
              title: 'Ý nghĩa Điều răn thứ hai',
              purpose: 'Hiểu bổn phận tôn kính Danh Chúa',
              sourceLessonId: 'lesson-mau-21',
            },
            {
              title: 'Thực hành mỗi ngày',
              purpose: 'Nghiêm trang khi vào nhà thờ',
              sourceLessonId: 'lesson-mau-21',
            },
          ],
          slides: [
            {
              id: 'slide-1',
              title: 'Lời Chúa Xh 20,7',
              body: 'Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt:
                'Ngươi không được dùng danh Đức Chúa, Thiên Chúa của ngươi, một cách bất xứng',
              imageDataUrl: '',
            },
            {
              id: 'slide-2',
              title: 'Ý nghĩa Điều răn thứ hai',
              body: 'Chúng ta phải kêu cầu, chúc tụng, ca ngợi và tôn vinh Danh Chúa.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt:
                'Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.',
              imageDataUrl: '',
            },
            {
              id: 'slide-3',
              title: 'Thực hành mỗi ngày',
              body: 'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
              sourceLessonId: 'lesson-mau-21',
              sourceExcerpt:
                'Em luôn nghiêm trang khi vào nhà thờ và cúi đầu chào Chúa mỗi khi đi ngang qua nhà thờ.',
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
  const blob = new Blob([JSON.stringify(template, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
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
  lessons: 'Bài học',
  quizzes: 'Bộ câu hỏi',
  questions: 'Câu hỏi',
  slideDecks: 'Bản nháp PowerPoint',
  gameSessions: 'Phiên chơi cũ',
  aiDrafts: 'Bản nháp AI',
  customCategories: 'Danh mục',
  kvStore: 'Cấu hình',
};

export const BackupPage: React.FC<{
  onBack: () => void;
  onImported: () => void;
}> = ({ onBack, onImported }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<FullBackup | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const readFile = async (file: File) => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      if (file.size > 50_000_000)
        throw new Error('File sao lưu vượt quá 50 MB.');
      const parsed = parseFullBackup(await file.text());
      setBackup(parsed);
      setPreview(await previewBackup(parsed));
    } catch (e) {
      setBackup(null);
      setPreview(null);
      setError(
        e instanceof Error ? e.message : 'Không đọc được file sao lưu.'
      );
    } finally {
      setBusy(false);
    }
  };

  const importData = async () => {
    if (!backup || !preview || busy) return;
    const message =
      mode === 'replace'
        ? 'Thay thế toàn bộ dữ liệu trên trình duyệt bằng bản sao lưu này? Dữ liệu hiện có sẽ bị xóa sau khi nhập thành công. Hãy xuất bản sao lưu hiện tại trước.'
        : 'Nhập gộp dữ liệu? Các bản ghi trùng ID sẽ được giữ nguyên ở trình duyệt hiện tại.';
    if (!window.confirm(message)) return;
    setBusy(true);
    setError('');
    try {
      await importFullBackup(backup, mode);
      setSuccess('Đã nhập dữ liệu thành công.');
      onImported();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Không thể nhập bản sao lưu. Dữ liệu hiện có được giữ nguyên.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9EE] text-[#3D2C1E]">
      <main className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 py-6">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          Quay lại
        </Button>

        <div>
          <h1 className="sb-h1">Sao lưu & Khôi phục dữ liệu</h1>
          <p className="mt-1 text-sm text-[#7A6352]">
            Toàn bộ bài học, câu hỏi và bản nháp PowerPoint nằm trên trình duyệt này. Hãy tải bản sao lưu định kỳ để bảo vệ dữ liệu.
          </p>
        </div>

        {/* 1. Xuất bản sao lưu */}
        <section className="sb-card p-5 sm:p-6 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5E9D5] text-[#9A7438] border border-[#DECAB0]">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="sb-h2">Xuất bản sao lưu</h2>
              <p className="mt-1 text-sm text-[#5B4636]">
                Tải trọn bộ bài học, bộ câu hỏi, bản nháp PowerPoint và hình minh họa về máy dưới dạng tệp JSON.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button
              type="button"
              variant="default"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  downloadFullBackup(await createFullBackup());
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : 'Không xuất được dữ liệu.'
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Download className="w-4 h-4 text-[#F5DE9B]" />
              Tải bản sao lưu JSON
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={downloadBackupTemplate}
            >
              Tải JSON mẫu sao lưu
            </Button>
          </div>
        </section>

        {/* 2. Khôi phục dữ liệu */}
        <section className="sb-card p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B9DDEB]/55 text-[#234354] border border-[#96C6DA]">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="sb-h2">Khôi phục dữ liệu</h2>
              <p className="mt-1 text-sm text-[#5B4636]">
                Chọn tệp sao lưu JSON để xem trước số lượng bản ghi trước khi gộp hoặc thay thế.
              </p>
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            aria-label="Chọn file sao lưu"
            className="block w-full text-sm text-[#5B4636] file:mr-3 file:rounded-lg file:border file:border-[#DECBB2] file:bg-[#F5E9D5] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[#3D2C1E] hover:file:bg-[#EAD8BA]"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void readFile(file);
            }}
          />

          {preview && backup && (
            <div className="space-y-4 rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-4">
              <p className="text-xs sm:text-sm font-semibold text-[#3D2C1E]">
                Xem trước file ·{' '}
                {new Date(backup.exportedAt).toLocaleString('vi-VN')} · schema v
                {backup.schemaVersion}
              </p>

              <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm sm:grid-cols-4">
                {Object.entries(preview.counts).map(([name, count]) => (
                  <div
                    key={name}
                    className="rounded-lg border border-[#EFE3D2] bg-[#FFFCF7] p-2.5"
                  >
                    <strong className="text-[#3D2C1E]">
                      {labels[name as keyof typeof labels]}
                    </strong>
                    <p className="text-xs text-[#7A6352] mt-0.5">
                      {count} bản ghi ·{' '}
                      {preview.collisions[name as keyof typeof labels]} trùng ID
                    </p>
                  </div>
                ))}
              </div>

              <fieldset className="space-y-2 text-sm">
                <legend className="font-semibold text-[#3D2C1E] mb-1">
                  Chế độ khôi phục
                </legend>
                <label className="flex items-start gap-2.5 cursor-pointer text-[#4A382B]">
                  <input
                    type="radio"
                    name="backup-mode"
                    className="mt-1 accent-[#5B4636]"
                    checked={mode === 'merge'}
                    onChange={() => setMode('merge')}
                  />
                  <span>
                    <strong>Nhập gộp (an toàn):</strong> Giữ nguyên dữ liệu hiện có trên máy khi trùng ID, chỉ thêm các mục mới.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer text-[#4A382B]">
                  <input
                    type="radio"
                    name="backup-mode"
                    className="mt-1 accent-[#A63434]"
                    checked={mode === 'replace'}
                    onChange={() => setMode('replace')}
                  />
                  <span>
                    <strong>Thay thế toàn bộ:</strong> Xóa dữ liệu hiện tại trên trình duyệt và dùng đúng dữ liệu trong tệp sao lưu.
                  </span>
                </label>
              </fieldset>

              {mode === 'replace' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3 text-xs sm:text-sm font-medium text-[#7A222E]">
                  <AlertTriangle className="w-4 h-4 text-[#A63434] shrink-0 mt-0.5" />
                  <span>
                    Lưu ý quan trọng: Chế độ thay thế sẽ ghi đè toàn bộ bài học và câu hỏi đang có trên trình duyệt. Hãy xuất bản sao lưu hiện tại trước nếu cần giữ lại.
                  </span>
                </div>
              )}

              <Button
                type="button"
                variant={mode === 'replace' ? 'danger' : 'default'}
                disabled={busy}
                onClick={() => void importData()}
              >
                {busy ? 'Đang nhập…' : 'Nhập dữ liệu'}
              </Button>
            </div>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[#DDA8B1] bg-[#EFCBD1]/55 p-3.5 text-sm font-medium text-[#7A222E]"
          >
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-xl border border-[#A7C192] bg-[#C7D9B7]/55 p-3.5 text-sm font-semibold text-[#284A24]"
          >
            <CheckCircle2 className="w-4 h-4" />
            {success}
          </p>
        )}
      </main>
    </div>
  );
};
