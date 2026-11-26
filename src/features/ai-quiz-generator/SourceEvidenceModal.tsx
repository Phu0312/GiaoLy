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

  const hasImagePreview = Boolean(
    matchedImagePage &&
      (matchedImagePage.imageDataUrl || matchedImagePage.thumbnailDataUrl)
  );

  return (
    <div
      data-testid="source-evidence-modal"
      className="fixed inset-0 z-50 bg-[#2C1E14]/60 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          hasImagePreview ? 'max-w-4xl' : 'max-w-2xl'
        } max-h-[90vh] overflow-hidden rounded-2xl bg-[#FFFCF7] shadow-storybook-lg border border-[#DECBB2] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE3D2] bg-[#F5E9D5]/60 px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#9A7438] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-serif text-sm sm:text-base font-bold text-[#3D2C1E] truncate">
                Đối chiếu nguồn bài học
              </h3>
              <p className="text-xs text-[#7A6352] truncate">
                {librarySource
                  ? `Bài ${librarySource[1]} • Slide ${librarySource[2]}`
                  : matchedExtractedPage?.lessonTitle
                    ? `${matchedExtractedPage.lessonTitle}${
                        question.sourceBlockId
                          ? ` • Đoạn ${question.sourceBlockId}`
                          : ''
                      }`
                    : question.sourcePage > 0
                      ? `Trang ${question.sourcePage}${
                          question.sourceBlockId
                            ? ` • Đoạn ${question.sourceBlockId}`
                            : ''
                        }`
                      : 'Chưa xác định đoạn nguồn cụ thể'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {question.evidenceVerified ? (
              <Badge variant="success">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Khớp nội dung nguồn</span>
                <span className="sm:hidden">Đã khớp</span>
              </Badge>
            ) : (
              <Badge variant="warning">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cần kiểm tra nguồn</span>
                <span className="sm:hidden">Kiểm tra</span>
              </Badge>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng xem nguồn"
              className="rounded-lg p-1.5 text-[#5B4636] hover:bg-[#F5E9D5]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          className={`overflow-y-auto p-4 sm:p-5 grid grid-cols-1 ${
            hasImagePreview ? 'lg:grid-cols-12' : ''
          } gap-4`}
        >
          <div
            className={
              hasImagePreview ? 'lg:col-span-7 space-y-3.5' : 'space-y-3.5'
            }
          >
            <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-3.5 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6352]">
                Câu hỏi đang đối chiếu
              </p>
              <p className="text-sm font-bold text-[#3D2C1E]">
                {question.content}
              </p>
            </div>

            <div className="rounded-xl border border-[#DFC06B] bg-[#F5DE9B]/45 p-3.5 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A5416]">
                Đoạn trích dẫn AI tham chiếu
              </p>
              <p className="text-sm text-[#3D2C1E] italic">
                &ldquo;
                {question.sourceExcerpt || 'Chưa có đoạn trích cụ thể'}
                &rdquo;
              </p>
              {!question.evidenceVerified && (
                <p className="text-xs font-medium text-[#7A5416] pt-1">
                  Giáo lý viên vui lòng đối chiếu với nội dung bài học bên dưới
                  trước khi duyệt.
                </p>
              )}
            </div>

            {matchedExtractedPage && (
              <div className="rounded-xl border border-[#E5D5BE] bg-[#FFFCF7] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#3D2C1E]">
                  Nội dung nguồn —{' '}
                  {matchedExtractedPage.lessonTitle ||
                    `Bài ${matchedExtractedPage.pageNumber}`}
                </p>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {matchedExtractedPage.blocks.map((block) => {
                    const isMatchedBlock = matchedBlock?.id === block.id;
                    return (
                      <div
                        key={block.id}
                        className={`rounded-lg p-2.5 text-xs border whitespace-pre-wrap ${
                          isMatchedBlock
                            ? 'bg-[#B9DDEB]/45 border-[#7CB4CB] text-[#234354] font-medium'
                            : 'bg-[#FFF9EE] border-[#EFE3D2] text-[#5B4636]'
                        }`}
                      >
                        <span className="font-mono text-[10px] text-[#7A6352] mr-1.5">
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

          {hasImagePreview && matchedImagePage && (
            <div className="lg:col-span-5 space-y-2">
              <p className="text-xs font-bold text-[#5B4636]">
                Ảnh trang {matchedImagePage.pageNumber} (
                {matchedImagePage.sourceFileName})
              </p>
              <div className="rounded-xl border border-[#E5D5BE] bg-[#FFF9EE] p-2 flex items-center justify-center min-h-[240px] max-h-[440px] overflow-hidden">
                <img
                  src={
                    matchedImagePage.imageDataUrl ||
                    matchedImagePage.thumbnailDataUrl
                  }
                  alt={`Trang nguồn ${matchedImagePage.pageNumber}`}
                  className="max-w-full max-h-[420px] object-contain rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-[#EFE3D2] px-4 sm:px-5 py-3 flex justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
};
