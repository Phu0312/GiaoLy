import React, { useRef, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Upload,
  Camera,
  RotateCw,
  Trash2,
  ZoomIn,
  AlertTriangle,
  Sparkles,
  ArrowUp,
  ArrowDown,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Plus,
  ShieldAlert,
  ArrowRight,
  Loader2,
  Eye,
} from 'lucide-react';
import {
  ExtractedBlockKind,
  ExtractedContentBlock,
  ExtractedPageResult,
  ExtractionRunMetrics,
  ExtractionSourceType,
  OcrProviderPreference,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MAX_TOTAL_PAGES } from './documentProcessor';

interface Step1UploadAndExtractProps {
  pages: UploadedSourcePage[];
  extractedPages: ExtractedPageResult[];
  consentAccepted: boolean;
  selectedProvider: OcrProviderPreference;
  isProcessingFiles: boolean;
  isExtracting: boolean;
  extractProgress: { completed: number; total: number; label: string } | null;
  extractionMetrics?: ExtractionRunMetrics | null;
  uploadErrors: string[];
  extractError: string | null;
  onConsentChange: (accepted: boolean) => void;
  onProviderChange: (provider: OcrProviderPreference) => void;
  onOpenCompareModal: () => void;
  onFilesSelected: (files: File[]) => void;
  onReorderPages: (nextPages: UploadedSourcePage[]) => void;
  onRotatePage: (pageId: string) => void;
  onRemovePage: (pageId: string) => void;
  onExtractWithAi: () => void;
  onUpdateExtractedPage: (
    pageNumber: number,
    updated: ExtractedPageResult
  ) => void;
  onProceedToStep2: () => void;
}

const BLOCK_KIND_LABELS: Record<ExtractedBlockKind, string> = {
  title: 'Tiêu đề',
  paragraph: 'Đoạn văn',
  key_point: 'Ý chính',
  term: 'Thuật ngữ',
  quote: 'Trích dẫn',
  uncertain: 'Cần kiểm tra',
};

const EXTRACTION_SOURCE_LABELS: Record<ExtractionSourceType, string> = {
  pdf_text: 'PDF văn bản',
  mistral_ocr: 'Mistral OCR',
  gemini_vision: 'Gemini Vision',
  tesseract_ocr: 'OCR cục bộ',
  groq_vision: 'Groq Vision AI',
  cache: 'Bộ nhớ đệm',
};

interface SortablePageTileProps {
  page: UploadedSourcePage;
  index: number;
  total: number;
  isExtracted: boolean;
  disabled: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRotate: () => void;
  onZoom: () => void;
  onRemove: () => void;
}

const SortablePageTile: React.FC<SortablePageTileProps> = ({
  page,
  index,
  total,
  isExtracted,
  disabled,
  onMoveUp,
  onMoveDown,
  onRotate,
  onZoom,
  onRemove,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: page.id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`uploaded-page-card-${page.pageNumber}`}
      className={`rounded-xl border bg-white p-2.5 shadow-sm transition-shadow flex flex-col gap-2 ${
        isDragging ? 'ring-2 ring-blue-500 shadow-lg' : 'border-slate-200'
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="relative aspect-[3/4] rounded-lg bg-slate-100 overflow-hidden border border-slate-200 cursor-grab active:cursor-grabbing group"
        title="Kéo thả để sắp xếp thứ tự trang"
      >
        {page.thumbnailDataUrl || page.imageDataUrl ? (
          <img
            src={page.thumbnailDataUrl || page.imageDataUrl}
            alt={`Trang ${page.pageNumber}: ${page.sourceFileName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-3 text-center">
            <FileText className="w-8 h-8 mb-1" />
            <span className="text-xs font-medium">{page.sourceFileName}</span>
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <span className="rounded-md bg-slate-900/80 text-white px-2 py-0.5 text-[11px] font-bold">
            Trang {page.pageNumber}
          </span>
          {page.extractionMode === 'pdf_text' ? (
            <span className="rounded-md bg-emerald-600/90 text-white px-1.5 py-0.5 text-[10px] font-semibold">
              PDF chữ
            </span>
          ) : (
            <span className="rounded-md bg-blue-600/90 text-white px-1.5 py-0.5 text-[10px] font-semibold">
              Ảnh scan
            </span>
          )}
        </div>

        {isExtracted && (
          <div
            className="absolute bottom-2 right-2 rounded-full bg-emerald-600 text-white p-1 shadow"
            title="Đã đọc nội dung"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom();
          }}
          aria-label={`Xem lớn trang ${page.pageNumber}`}
          className="absolute bottom-2 left-2 rounded-lg bg-white/90 hover:bg-white text-slate-700 p-1.5 shadow-sm border border-slate-200 transition-opacity"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
      </div>

      {page.isBlurryWarning && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
          <span>Ảnh có thể bị mờ — nên kiểm tra chữ sau khi đọc</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-1 text-xs">
        <span className="truncate text-slate-500 max-w-[110px]" title={page.sourceFileName}>
          {page.sourceFileName}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={disabled || index === 0}
            onClick={onMoveUp}
            aria-label={`Đưa trang ${page.pageNumber} lên trước`}
            className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled || index === total - 1}
            onClick={onMoveDown}
            aria-label={`Đưa trang ${page.pageNumber} xuống sau`}
            className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onRotate}
            aria-label={`Xoay trang ${page.pageNumber} 90 độ`}
            className="p-1 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            title="Xoay 90°"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onRemove}
            aria-label={`Xóa trang ${page.pageNumber}`}
            className="p-1 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-35"
            title="Xóa trang"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const Step1UploadAndExtract: React.FC<Step1UploadAndExtractProps> = ({
  pages,
  extractedPages,
  consentAccepted,
  selectedProvider,
  isProcessingFiles,
  isExtracting,
  extractProgress,
  extractionMetrics,
  uploadErrors,
  extractError,
  onConsentChange,
  onProviderChange,
  onOpenCompareModal,
  onFilesSelected,
  onReorderPages,
  onRotatePage,
  onRemovePage,
  onExtractWithAi,
  onUpdateExtractedPage,
  onProceedToStep2,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [zoomPage, setZoomPage] = useState<UploadedSourcePage | null>(null);
  const [showImageBesideText, setShowImageBesideText] = useState(true);
  const [activeExtractPageIdx, setActiveExtractPageIdx] = useState(0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = pages.findIndex((p) => p.id === active.id);
    const newIdx = pages.findIndex((p) => p.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    onReorderPages(arrayMove(pages, oldIdx, newIdx));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isProcessingFiles || isExtracting) return;
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length > 0) onFilesSelected(dropped);
  };

  const extractedMap = new Map(extractedPages.map((ep) => [ep.pageNumber, ep]));
  const safeExtractIdx = Math.min(
    activeExtractPageIdx,
    Math.max(0, extractedPages.length - 1)
  );
  const currentExtracted = extractedPages[safeExtractIdx] ?? null;
  const matchingSourcePage = currentExtracted
    ? pages.find((p) => p.pageNumber === currentExtracted.pageNumber) ?? null
    : null;

  const hasReadableExtractedText = extractedPages.some(
    (p) =>
      p.lessonTitle.trim().length > 0 ||
      p.mainSummary.trim().length > 0 ||
      p.blocks.some((b) => b.text.trim().length >= 5)
  );

  const updateBlock = (
    page: ExtractedPageResult,
    blockId: string,
    patch: Partial<ExtractedContentBlock>
  ) => {
    const nextBlocks = page.blocks.map((b) =>
      b.id === blockId ? { ...b, ...patch } : b
    );
    onUpdateExtractedPage(page.pageNumber, {
      ...page,
      blocks: nextBlocks,
      editedByUser: true,
    });
  };

  const addBlockToPage = (page: ExtractedPageResult) => {
    const nextIdx = page.blocks.length + 1;
    const newBlock: ExtractedContentBlock = {
      id: `p${page.pageNumber}-b${nextIdx}-${Date.now().toString(36).slice(-3)}`,
      pageNumber: page.pageNumber,
      kind: 'paragraph',
      text: '',
      needsReview: false,
    };
    onUpdateExtractedPage(page.pageNumber, {
      ...page,
      blocks: [...page.blocks, newBlock],
      editedByUser: true,
    });
  };

  const deleteBlockFromPage = (page: ExtractedPageResult, blockId: string) => {
    onUpdateExtractedPage(page.pageNumber, {
      ...page,
      blocks: page.blocks.filter((b) => b.id !== blockId),
      editedByUser: true,
    });
  };

  return (
    <div className="space-y-6">
      {/* Privacy & Explicit AI Notice */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-slate-700 space-y-1">
            <p className="font-bold text-slate-900">
              Lưu ý bảo mật & xử lý tài liệu bằng AI
            </p>
            <p>
              Các trang sách hoặc đoạn văn bản bạn chọn sẽ được gửi qua máy chủ
              bảo mật đến nhà cung cấp <strong>Groq AI</strong> để đọc chữ và tạo
              câu hỏi. Tài liệu không được đăng công khai hay lưu vĩnh viễn trên
              máy chủ.
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer select-none pl-8">
          <input
            type="checkbox"
            data-testid="ai-consent-checkbox"
            checked={consentAccepted}
            onChange={(e) => onConsentChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            Tôi đồng ý gửi ảnh/nội dung tài liệu này đến Groq AI để hỗ trợ soạn câu hỏi giáo lý.
          </span>
        </label>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-6 text-center hover:border-blue-400 transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
          data-testid="ai-file-input"
          className="hidden"
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            if (list.length > 0) onFilesSelected(list);
            e.target.value = '';
          }}
        />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-3">
          {isProcessingFiles ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <Upload className="w-6 h-6" />
          )}
        </div>
        <h2 className="text-base font-bold text-slate-900">
          Tải ảnh trang sách giáo lý hoặc tệp PDF
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Hỗ trợ JPG, PNG, WebP (tối đa 10 MB/ảnh) và PDF (tối đa 25 MB). Tối đa{' '}
          {MAX_TOTAL_PAGES} trang mỗi bộ.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            type="button"
            variant="default"
            disabled={isProcessingFiles || isExtracting}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon className="w-4 h-4" />
            {isProcessingFiles ? 'Đang xử lý tài liệu...' : 'Chọn ảnh hoặc PDF'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isProcessingFiles || isExtracting}
            onClick={() => fileInputRef.current?.click()}
          >
            <Camera className="w-4 h-4" />
            Chụp từ camera (điện thoại)
          </Button>
        </div>

        {uploadErrors.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-left text-xs font-medium text-rose-800 space-y-1"
          >
            {uploadErrors.map((err, i) => (
              <p key={i}>• {err}</p>
            ))}
          </div>
        )}
      </div>

      {/* Uploaded Pages Thumbnails + Reorder + Action */}
      {pages.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Thứ tự các trang tài liệu ({pages.length}/{MAX_TOTAL_PAGES} trang)
              </h3>
              <p className="text-xs text-slate-500">
                Kéo thả hoặc dùng nút mũi tên để xếp đúng thứ tự bài học trước khi AI đọc.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Chọn dịch vụ đọc tài liệu"
                data-testid="ocr-provider-select"
                disabled={isExtracting}
                value={selectedProvider}
                onChange={(e) =>
                  onProviderChange(e.target.value as OcrProviderPreference)
                }
                className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
              >
                <option value="auto">Tự động (Ưu tiên độ chuẩn)</option>
                <option value="mistral">Mistral OCR</option>
                <option value="gemini">Gemini Vision</option>
              </select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="open-ocr-compare-btn"
                disabled={isExtracting || isProcessingFiles}
                onClick={onOpenCompareModal}
              >
                So sánh Mistral vs Gemini
              </Button>

              <Button
                type="button"
                variant="default"
                data-testid="ai-extract-btn"
                disabled={!consentAccepted || isExtracting || isProcessingFiles}
                onClick={onExtractWithAi}
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang đọc nội dung...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {extractedPages.length > 0
                      ? 'Đọc lại nội dung bằng AI'
                      : 'Đọc nội dung bằng AI'}
                  </>
                )}
              </Button>
            </div>
          </div>

          {!consentAccepted && (
            <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Hãy đánh dấu ô xác nhận gửi tài liệu đến Groq AI phía trên để bật nút đọc nội dung.
            </p>
          )}

          {extractProgress && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
                <span>{extractProgress.label}</span>
                <span>
                  {extractProgress.completed}/{extractProgress.total} trang
                </span>
              </div>
              <div className="h-2 rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (extractProgress.completed / Math.max(1, extractProgress.total)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {extractError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs sm:text-sm font-medium text-rose-800"
            >
              {extractError}
            </div>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={pages.map((p) => p.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {pages.map((page, index) => (
                  <SortablePageTile
                    key={page.id}
                    page={page}
                    index={index}
                    total={pages.length}
                    isExtracted={extractedMap.has(page.pageNumber)}
                    disabled={isExtracting || isProcessingFiles}
                    onMoveUp={() => {
                      if (index > 0) onReorderPages(arrayMove(pages, index, index - 1));
                    }}
                    onMoveDown={() => {
                      if (index < pages.length - 1)
                        onReorderPages(arrayMove(pages, index, index + 1));
                    }}
                    onRotate={() => onRotatePage(page.id)}
                    onZoom={() => setZoomPage(page)}
                    onRemove={() => onRemovePage(page.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </section>
      )}

      {/* Stage A Extracted Content Review Editor */}
      {extractedPages.length > 0 && currentExtracted && (
        <section
          data-testid="extracted-content-review"
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Kiểm tra & sửa nội dung đã đọc
                </h3>
                <Badge variant="success">
                  {extractedPages.length} trang đã đọc
                </Badge>
                {currentExtracted.extractionSource && (
                  <Badge variant="primary">
                    {EXTRACTION_SOURCE_LABELS[currentExtracted.extractionSource]}
                    {currentExtracted.ocrQuality
                      ? ` (${currentExtracted.ocrQuality.score}%)`
                      : ''}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Chỉnh sửa trực tiếp nếu có lỗi chính tả hoặc chữ mờ. Việc sửa tay ở đây không tốn lượt gọi AI.
              </p>
              {extractionMetrics && (
                <p
                  data-testid="extraction-metrics-summary"
                  className="text-[11px] text-slate-500 mt-1"
                >
                  Thời gian: {(extractionMetrics.durationMs / 1000).toFixed(1)}s •{' '}
                  PDF chữ: {extractionMetrics.pdfTextPages} •{' '}
                  OCR cục bộ: {extractionMetrics.ocrPassedPages} •{' '}
                  Groq Vision: {extractionMetrics.visionFallbackPages} •{' '}
                  Cache: {extractionMetrics.cacheHitPages} •{' '}
                  Request AI: {extractionMetrics.requestCount} ({extractionMetrics.totalTokens.toLocaleString()} tokens)
                </p>
              )}
            </div>

            {matchingSourcePage && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowImageBesideText((v) => !v)}
              >
                <Eye className="w-3.5 h-3.5" />
                {showImageBesideText ? 'Ẩn ảnh đối chiếu' : 'Hiện ảnh đối chiếu'}
              </Button>
            )}
          </div>

          {/* Page Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {extractedPages.map((ep, idx) => (
              <button
                key={ep.pageNumber}
                type="button"
                onClick={() => setActiveExtractPageIdx(idx)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  idx === safeExtractIdx
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>Trang {ep.pageNumber}</span>
                {ep.hasUnreadableParts && (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                )}
              </button>
            ))}
          </div>

          {currentExtracted.hasUnreadableParts &&
            currentExtracted.uncertainSegments.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Một số chữ trong trang {currentExtracted.pageNumber} có thể chưa rõ:
                </p>
                {currentExtracted.uncertainSegments.map((seg, i) => (
                  <p key={i} className="pl-5">
                    • {seg}
                  </p>
                ))}
              </div>
            )}

          <div
            className={`grid gap-4 ${
              showImageBesideText && matchingSourcePage
                ? 'grid-cols-1 lg:grid-cols-12'
                : 'grid-cols-1'
            }`}
          >
            {/* Left: Editable Extracted Blocks */}
            <div
              className={`space-y-3 ${
                showImageBesideText && matchingSourcePage
                  ? 'lg:col-span-7'
                  : ''
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tiêu đề bài học (Trang {currentExtracted.pageNumber})
                  </label>
                  <input
                    type="text"
                    value={currentExtracted.lessonTitle}
                    onChange={(e) =>
                      onUpdateExtractedPage(currentExtracted.pageNumber, {
                        ...currentExtracted,
                        lessonTitle: e.target.value,
                        editedByUser: true,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tóm tắt ý chính
                  </label>
                  <input
                    type="text"
                    value={currentExtracted.mainSummary}
                    onChange={(e) =>
                      onUpdateExtractedPage(currentExtracted.pageNumber, {
                        ...currentExtracted,
                        mainSummary: e.target.value,
                        editedByUser: true,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Các đoạn nội dung đã trích xuất ({currentExtracted.blocks.length})
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBlockToPage(currentExtracted)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm đoạn
                  </Button>
                </div>

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {currentExtracted.blocks.map((block, bIdx) => (
                    <div
                      key={block.id}
                      className={`rounded-xl border p-3 space-y-2 ${
                        block.needsReview || block.kind === 'uncertain'
                          ? 'border-amber-300 bg-amber-50/60'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            {block.id}
                          </span>
                          <Badge
                            variant={
                              block.needsReview || block.kind === 'uncertain'
                                ? 'warning'
                                : 'neutral'
                            }
                          >
                            {BLOCK_KIND_LABELS[block.kind] || block.kind}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={block.needsReview}
                              onChange={(e) =>
                                updateBlock(currentExtracted, block.id, {
                                  needsReview: e.target.checked,
                                })
                              }
                            />
                            Cần rà soát
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              deleteBlockFromPage(currentExtracted, block.id)
                            }
                            aria-label={`Xóa đoạn ${block.id}`}
                            className="text-rose-600 hover:bg-rose-100 p-1 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        data-testid={`extracted-block-input-${currentExtracted.pageNumber}-${bIdx}`}
                        value={block.text}
                        onChange={(e) =>
                          updateBlock(currentExtracted, block.id, {
                            text: e.target.value,
                            needsReview: false,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Original Page Image Comparison */}
            {showImageBesideText && matchingSourcePage && (
              <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Ảnh gốc Trang {matchingSourcePage.pageNumber}</span>
                  <button
                    type="button"
                    onClick={() => setZoomPage(matchingSourcePage)}
                    className="text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    Phóng to
                  </button>
                </div>
                <div className="rounded-lg overflow-hidden border border-slate-200 bg-white max-h-[440px] flex items-center justify-center">
                  <img
                    src={
                      matchingSourcePage.imageDataUrl ||
                      matchingSourcePage.thumbnailDataUrl
                    }
                    alt={`Trang ${matchingSourcePage.pageNumber}`}
                    className="w-full h-auto max-h-[430px] object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Footer Next Step */}
      <div className="flex justify-end pt-2">
        <Button
          type="button"
          variant="default"
          size="lg"
          data-testid="ai-step1-next-btn"
          disabled={!hasReadableExtractedText || isExtracting}
          onClick={onProceedToStep2}
        >
          <span>Tiếp tục: Thiết lập đề</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Image Lightbox Modal */}
      {zoomPage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setZoomPage(null)}
        >
          <div
            className="relative max-w-3xl w-full max-h-[90vh] rounded-2xl bg-white p-3 shadow-2xl flex flex-col gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-sm font-bold text-slate-900">
                Trang {zoomPage.pageNumber} — {zoomPage.sourceFileName}
              </span>
              <button
                type="button"
                onClick={() => setZoomPage(null)}
                aria-label="Đóng ảnh phóng to"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto flex-1 rounded-xl bg-slate-100 flex items-center justify-center p-2">
              <img
                src={zoomPage.imageDataUrl || zoomPage.thumbnailDataUrl}
                alt={`Phóng to trang ${zoomPage.pageNumber}`}
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
