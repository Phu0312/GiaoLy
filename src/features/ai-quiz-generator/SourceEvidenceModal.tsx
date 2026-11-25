import React from 'react';
import { X, BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  AiGeneratedQuestionDraft,
  ExtractedPageResult,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface SourceEvidenceModalProps {
  open: boolean;
  question: AiGeneratedQuestionDraft | null;
  extractedPages: ExtractedPageResult[];
  uploadedPages: UploadedSourcePage[];
  onClose: () => void;
}

export const SourceEvidenceModal: React.FC<SourceEvidenceModalProps> = ({
  open,
  question,
  extractedPages,
  uploadedPages,
  onClose,
}) => {
  if (!open || !question) return null;

  const matchedExtractedPage =
    extractedPages.find((p) => p.pageNumber === question.sourcePage) ??
    extractedPages[0] ??
    null;

  const matchedImagePage =
    uploadedPages.find((p) => p.pageNumber === question.sourcePage) ??
    uploadedPages[0] ??
    null;

  const matchedBlock =
    matchedExtractedPage?.blocks.find((b) => b.id === question.sourceBlockId) ??
    null;
  const librarySource = question.sourceBlockId.match(/^l(\d+)-s(\d+)$/);

  return (
    <div
      data-testid="source-evidence-modal"
      className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Đối chiếu nguồn sách giáo lý
              </h3>
              <p className="text-xs text-slate-500">
                {librarySource
                  ? `Bài ${librarySource[1]} • Slide ${librarySource[2]}`
                  : question.sourcePage > 0
                  ? `Trang ${question.sourcePage}${
                      question.sourceBlockId
                        ? ` • Đoạn ${question.sourceBlockId}`
                        : ''
                    }`
                  : 'Chưa xác định trang nguồn cụ thể'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {question.evidenceVerified ? (
              <Badge variant="success">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Khớp văn bản đã đọc
              </Badge>
            ) : (
              <Badge variant="warning">
                <AlertTriangle className="w-3.5 h-3.5" />
                Cần kiểm tra nguồn
              </Badge>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xem nguồn"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Question + Cited Excerpt + Extracted Page Text */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Câu hỏi đang đối chiếu
              </p>
              <p className="text-sm font-bold text-slate-900">
                {question.content}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                Đoạn trích dẫn AI tham chiếu
              </p>
              <p className="text-sm text-amber-950 italic">
                &ldquo;
                {question.sourceExcerpt || 'Chưa có đoạn trích cụ thể'}
                &rdquo;
              </p>
              {!question.evidenceVerified && (
                <p className="text-xs font-medium text-amber-800 pt-1">
                  Hệ thống không tìm thấy sự trùng khớp rõ ràng trong văn bản đã
                  đọc — giáo lý viên nên tự đối chiếu trang ảnh bên cạnh.
                </p>
              )}
            </div>

            {matchedExtractedPage && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <p className="text-xs font-bold text-slate-800">
                  Nội dung đã đọc từ {librarySource ? `Bài ${librarySource[1]}` : `Trang ${matchedExtractedPage.pageNumber}`}:{' '}
                  {matchedExtractedPage.lessonTitle || '(Chưa có tiêu đề)'}
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {matchedExtractedPage.blocks.map((block) => {
                    const isMatchedBlock = matchedBlock?.id === block.id;
                    return (
                      <div
                        key={block.id}
                        className={`rounded-lg p-2.5 text-xs border ${
                          isMatchedBlock
                            ? 'bg-blue-50 border-blue-400 text-slate-900 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-mono text-[10px] text-slate-500 mr-1.5">
                          [{block.id}]
                        </span>
                        <span>{block.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Original Book Page Image */}
          <div className="lg:col-span-5 space-y-2">
            <p className="text-xs font-bold text-slate-700">
              {matchedImagePage
                ? `Ảnh trang ${matchedImagePage.pageNumber} (${matchedImagePage.sourceFileName})`
                : 'Không có ảnh gốc kèm theo'}
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-100 p-2 flex items-center justify-center min-h-[260px] max-h-[460px] overflow-hidden">
              {matchedImagePage &&
              (matchedImagePage.imageDataUrl ||
                matchedImagePage.thumbnailDataUrl) ? (
                <img
                  src={
                    matchedImagePage.imageDataUrl ||
                    matchedImagePage.thumbnailDataUrl
                  }
                  alt={`Trang nguồn ${matchedImagePage.pageNumber}`}
                  className="max-w-full max-h-[440px] object-contain rounded-lg"
                />
              ) : (
                <p className="text-xs text-slate-500 text-center px-4">
                  Trang tài liệu được xử lý từ lớp văn bản PDF hoặc bản nháp đã thu gọn ảnh.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 py-3 flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
};
