import React, { useState, useRef } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileJson,
  Upload,
  X,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  downloadExcelTemplate,
  downloadJsonTemplate,
  parseExcelBuffer,
  parseQuizJsonString,
} from '@/services/importExportService';
import { ImportRowError, DEFAULT_CATEGORIES } from '@/types/quiz';
import { QuestionFormValues } from '@/utils/validation';

interface ImportExportModalProps {
  open: boolean;
  onClose: () => void;
  mode: 'create-quiz' | 'append-questions';
  onImportQuestions: (
    questions: QuestionFormValues[],
    quizMeta?: {
      title: string;
      description: string;
      category: string;
    }
  ) => Promise<void> | void;
}

export const ImportExportModal: React.FC<ImportExportModalProps> = ({
  open,
  onClose,
  mode,
  onImportQuestions,
}) => {
  const [quizTitle, setQuizTitle] = useState('Bộ câu hỏi nhập từ file');
  const [quizCategory, setQuizCategory] = useState<string>(DEFAULT_CATEGORIES[0]);
  const [quizDescription, setQuizDescription] = useState(
    'Bộ câu hỏi giáo lý được nhập từ tài liệu của Giáo lý viên.'
  );
  const [parsedQuestions, setParsedQuestions] = useState<QuestionFormValues[]>([]);
  const [errors, setErrors] = useState<ImportRowError[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setErrors([]);
    setParsedQuestions([]);

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) {
      const text = await file.text();
      const { metadata, questionsResult } = parseQuizJsonString(text);
      if (metadata) {
        setQuizTitle(metadata.title);
        setQuizDescription(metadata.description);
        setQuizCategory(metadata.category);
      } else {
        setQuizTitle(file.name.replace(/\.json$/i, ''));
      }
      setParsedQuestions(questionsResult.validQuestions);
      setErrors(questionsResult.errors);
    } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      const buffer = await file.arrayBuffer();
      const result = parseExcelBuffer(buffer);
      setQuizTitle(file.name.replace(/\.(xlsx|xls)$/i, ''));
      setParsedQuestions(result.validQuestions);
      setErrors(result.errors);
    } else {
      setErrors([
        {
          row: 1,
          field: 'File',
          message: 'Chỉ hỗ trợ file Excel (.xlsx, .xls) hoặc file JSON (.json).',
        },
      ]);
    }
  };

  const handleConfirmImport = async () => {
    if (parsedQuestions.length === 0) return;
    setIsSubmitting(true);
    try {
      await onImportQuestions(
        parsedQuestions,
        mode === 'create-quiz'
          ? {
              title: quizTitle.trim() || 'Bộ câu hỏi mới',
              description: quizDescription.trim(),
              category: quizCategory,
            }
          : undefined
      );
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-4 border-[#BDE7FF] bg-[#FFFDF7] p-6 md:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-rose-100 hover:text-rose-600 transition-colors"
          aria-label="Đóng hộp thoại nhập dữ liệu"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CFF5D2] text-emerald-700">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800">
              Nhập câu hỏi từ Excel hoặc JSON
            </h2>
            <p className="text-sm text-slate-600">
              Hỗ trợ kiểm tra dữ liệu tự động và báo lỗi chi tiết theo từng dòng
            </p>
          </div>
        </div>

        {/* Hướng dẫn & Tải file mẫu */}
        <div className="rounded-2xl bg-[#FFF1B8]/60 border-2 border-amber-200 p-4 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-amber-950">
              <p className="font-extrabold mb-1">📋 Cấu trúc cột chuẩn trong file Excel:</p>
              <code className="text-xs bg-white/80 px-2 py-1 rounded border border-amber-300 block">
                Question | OptionA | OptionB | OptionC | OptionD | CorrectAnswer | Explanation | Difficulty
              </code>
              <p className="text-xs mt-1 text-amber-900">
                * Cột <strong>CorrectAnswer</strong> điền chữ cái <strong>A, B, C</strong> hoặc <strong>D</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Button
                type="button"
                variant="pastelYellow"
                size="sm"
                onClick={downloadExcelTemplate}
              >
                <Download className="w-4 h-4" />
                Tải Excel mẫu
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadJsonTemplate}
                className="bg-white"
              >
                <FileJson className="w-4 h-4 text-blue-600" />
                Tải JSON mẫu
              </Button>
            </div>
          </div>
        </div>

        {/* Upload Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-3 border-dashed border-sky-300 bg-[#BDE7FF]/20 hover:bg-[#BDE7FF]/35 transition-colors p-6 text-center mb-5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white text-sky-600 shadow-sm">
            <Upload className="w-6 h-6" />
          </div>
          <p className="font-extrabold text-slate-800">
            {fileName ? `Đã chọn: ${fileName}` : 'Bấm vào đây để chọn file Excel (.xlsx) hoặc JSON (.json)'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Hệ thống sẽ đọc và kiểm tra tính hợp lệ của từng câu hỏi trước khi lưu
          </p>
        </div>

        {/* Metadata form if creating a new quiz */}
        {mode === 'create-quiz' && parsedQuestions.length > 0 && (
          <div className="space-y-3 rounded-2xl bg-white p-4 border-2 border-slate-200 mb-5">
            <h3 className="text-sm font-extrabold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Thông tin bộ câu hỏi mới
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Tên bộ câu hỏi
                </label>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Chủ đề giáo lý
                </label>
                <select
                  value={quizCategory}
                  onChange={(e) => setQuizCategory(e.target.value)}
                  className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-sky-400 focus:outline-none bg-white"
                >
                  {DEFAULT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Validation Summary */}
        {parsedQuestions.length > 0 && (
          <div className="rounded-2xl bg-[#CFF5D2]/50 border-2 border-emerald-300 p-4 mb-4 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div className="text-sm">
              <p className="font-extrabold text-emerald-950">
                Tìm thấy {parsedQuestions.length} câu hỏi hợp lệ sẵn sàng nhập!
              </p>
              <p className="text-xs text-emerald-800">
                Ví dụ câu 1: "{parsedQuestions[0].content}" (Đáp án đúng: {parsedQuestions[0].correctAnswer})
              </p>
            </div>
          </div>
        )}

        {/* Error List by Row */}
        {errors.length > 0 && (
          <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 p-4 mb-5 max-h-48 overflow-y-auto">
            <div className="flex items-center gap-2 font-extrabold text-rose-800 text-sm mb-2">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              Phát hiện {errors.length} lỗi dữ liệu cần lưu ý:
            </div>
            <ul className="space-y-1 text-xs text-rose-700 font-medium list-disc list-inside">
              {errors.map((err, i) => (
                <li key={i}>{err.message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button
            type="button"
            variant="emerald"
            disabled={parsedQuestions.length === 0 || isSubmitting}
            onClick={handleConfirmImport}
          >
            <FileJson className="w-4 h-4" />
            {mode === 'create-quiz'
              ? `Tạo bộ câu hỏi (${parsedQuestions.length} câu)`
              : `Thêm ${parsedQuestions.length} câu hỏi vào danh sách`}
          </Button>
        </div>
      </div>
    </div>
  );
};
