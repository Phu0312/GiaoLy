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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E14]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DECBB2] bg-[#FFFCF7] p-6 md:p-7 shadow-storybook-lg">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg bg-[#F5E9D5] p-1.5 text-[#5B4636] hover:bg-[#EFCBD1]/55 hover:text-[#7A222E] transition-colors"
          aria-label="Đóng hộp thoại nhập dữ liệu"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C7D9B7]/65 text-[#284A24] border border-[#A7C192]">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold text-[#3D2C1E]">
              Nhập câu hỏi từ Excel hoặc JSON
            </h2>
            <p className="text-xs sm:text-sm text-[#7A6352]">
              Kiểm tra dữ liệu tự động và báo lỗi chi tiết theo từng dòng.
            </p>
          </div>
        </div>

        {/* Hướng dẫn & Tải file mẫu */}
        <div className="rounded-xl bg-[#F5E9D5]/70 border border-[#DECAB0] p-4 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#3D2C1E]">
              <p className="font-bold mb-1">Cấu trúc cột chuẩn trong file Excel:</p>
              <code className="text-xs bg-[#FFFCF7] px-2 py-1 rounded border border-[#DECBB2] block">
                Question | OptionA | OptionB | OptionC | OptionD | CorrectAnswer | Explanation | Difficulty
              </code>
              <p className="text-xs mt-1 text-[#5B4636]">
                Cột <strong>CorrectAnswer</strong> điền chữ cái <strong>A, B, C</strong> hoặc <strong>D</strong>.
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
              >
                <FileJson className="w-4 h-4 text-[#9A7438]" />
                Tải JSON mẫu
              </Button>
            </div>
          </div>
        </div>

        {/* Upload Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-[#C7A46A] bg-[#FFF9EE] hover:bg-[#F5E9D5]/60 transition-colors p-6 text-center mb-5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFFCF7] border border-[#DECBB2] text-[#9A7438]">
            <Upload className="w-5 h-5" />
          </div>
          <p className="font-bold text-[#3D2C1E]">
            {fileName
              ? `Đã chọn: ${fileName}`
              : 'Bấm vào đây để chọn file Excel (.xlsx) hoặc JSON (.json)'}
          </p>
          <p className="text-xs text-[#7A6352] mt-1">
            Hệ thống sẽ đọc và kiểm tra từng câu hỏi trước khi lưu.
          </p>
        </div>

        {/* Metadata form if creating a new quiz */}
        {mode === 'create-quiz' && parsedQuestions.length > 0 && (
          <div className="space-y-3 rounded-xl bg-[#FFF9EE] p-4 border border-[#E5D5BE] mb-5">
            <h3 className="text-sm font-bold text-[#3D2C1E] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#9A7438]" />
              Thông tin bộ câu hỏi mới
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                  Tên bộ câu hỏi
                </label>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="sb-input font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B4636] mb-1">
                  Chủ đề giáo lý
                </label>
                <select
                  value={quizCategory}
                  onChange={(e) => setQuizCategory(e.target.value)}
                  className="sb-input font-semibold"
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
          <div className="rounded-xl bg-[#C7D9B7]/45 border border-[#A7C192] p-4 mb-4 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#3B6E45] shrink-0" />
            <div className="text-sm">
              <p className="font-bold text-[#223B1E]">
                Tìm thấy {parsedQuestions.length} câu hỏi hợp lệ sẵn sàng nhập!
              </p>
              <p className="text-xs text-[#284A24]">
                Ví dụ câu 1: &ldquo;{parsedQuestions[0].content}&rdquo; (Đáp án đúng:{' '}
                {parsedQuestions[0].correctAnswer})
              </p>
            </div>
          </div>
        )}

        {/* Error List by Row */}
        {errors.length > 0 && (
          <div className="rounded-xl bg-[#EFCBD1]/55 border border-[#DDA8B1] p-4 mb-5 max-h-48 overflow-y-auto">
            <div className="flex items-center gap-2 font-bold text-[#7A222E] text-sm mb-2">
              <AlertTriangle className="w-5 h-5 text-[#A63434] shrink-0" />
              Phát hiện {errors.length} lỗi dữ liệu cần lưu ý:
            </div>
            <ul className="space-y-1 text-xs text-[#7A222E] font-medium list-disc list-inside">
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
