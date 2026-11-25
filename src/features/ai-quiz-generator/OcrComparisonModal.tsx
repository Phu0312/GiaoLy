import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Loader2,
  Scale,
  X,
} from 'lucide-react';
import {
  ConcreteOcrProvider,
  ExtractedPageResult,
  ProviderComparisonEntry,
  ProviderComparisonResponse,
  UploadedSourcePage,
} from '@/types/aiQuiz';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AiClientError, compareOcrProviders } from './aiQuizApiClient';

interface OcrComparisonModalProps {
  open: boolean;
  pages: UploadedSourcePage[];
  accessCode?: string;
  onClose: () => void;
  onAdoptResult: (
    provider: ConcreteOcrProvider,
    pageResult: ExtractedPageResult
  ) => void;
}

export const OcrComparisonModal: React.FC<OcrComparisonModalProps> = ({
  open,
  pages,
  accessCode,
  onClose,
  onAdoptResult,
}) => {
  const imagePages = pages.filter((p) => p.imageDataUrl);
  const [selectedPageNumber, setSelectedPageNumber] = useState<number>(
    imagePages[0]?.pageNumber ?? 1
  );
  const [isComparing, setIsComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [result, setResult] = useState<ProviderComparisonResponse | null>(null);

  if (!open) return null;

  const targetPage =
    imagePages.find((p) => p.pageNumber === selectedPageNumber) ??
    imagePages[0] ??
    null;

  const handleRunCompare = async () => {
    if (!targetPage) return;
    setCompareError(null);
    setIsComparing(true);
    try {
      const res = await compareOcrProviders({
        page: targetPage,
        accessCode,
      });
      setResult(res);
    } catch (err) {
      setCompareError(
        err instanceof AiClientError
          ? err.userMessage
          : 'Không thể chạy so sánh OCR lúc này.'
      );
    } finally {
      setIsComparing(false);
    }
  };

  const renderProviderColumn = (
    title: string,
    entry: ProviderComparisonEntry,
    isWinner: boolean
  ) => (
    <div
      data-testid={`compare-col-${entry.provider}`}
      className={`rounded-xl border p-4 flex flex-col gap-3 ${
        isWinner
          ? 'border-emerald-400 bg-emerald-50/40'
          : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{title}</h4>
          <p className="text-[11px] font-mono text-slate-500">
            {entry.metrics?.model ||
              (entry.provider === 'mistral'
                ? 'mistral-ocr-latest'
                : 'gemini-3.5-flash-lite')}
          </p>
        </div>
        {isWinner && (
          <Badge variant="success">
            <Award className="w-3.5 h-3.5" />
            Đọc chuẩn hơn
          </Badge>
        )}
      </div>

      {!entry.configured ? (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
          {entry.error || 'Chưa cấu hình khóa API trên máy chủ.'}
        </div>
      ) : !entry.ok ? (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{entry.error || 'Đọc thất bại.'}</span>
        </div>
      ) : (
        <>
          {entry.metrics && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                <span className="text-[11px] text-slate-500 block">
                  Độ chính xác tiếng Việt
                </span>
                <span className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {entry.metrics.vietnameseQualityScore}% ({entry.metrics.readableWordCount} từ)
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                <span className="text-[11px] text-slate-500 block">
                  Thời gian & Chi phí ước tính
                </span>
                <span className="font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600" />
                    {(entry.metrics.durationMs / 1000).toFixed(2)}s
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Coins className="w-3 h-3" />$
                    {entry.metrics.estimatedCostUsd.toFixed(4)}
                  </span>
                </span>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 max-h-64 overflow-y-auto space-y-2 text-xs text-slate-800">
            {entry.page?.lessonTitle && (
              <p className="font-bold text-slate-900">
                {entry.page.lessonTitle}
              </p>
            )}
            {entry.page?.blocks.map((b) => (
              <p
                key={b.id}
                className={
                  b.needsReview
                    ? 'rounded bg-amber-50 border border-amber-200 px-2 py-1 text-amber-900'
                    : ''
                }
              >
                {b.text}
              </p>
            ))}
          </div>

          {entry.page && (
            <Button
              type="button"
              variant={isWinner ? 'emerald' : 'outline'}
              size="sm"
              onClick={() => {
                onAdoptResult(entry.provider, {
                  ...entry.page!,
                  extractionSource:
                    entry.provider === 'mistral'
                      ? 'mistral_ocr'
                      : 'gemini_vision',
                });
                onClose();
              }}
            >
              Áp dụng kết quả {entry.provider === 'mistral' ? 'Mistral OCR' : 'Gemini Vision'}
            </Button>
          )}
        </>
      )}
    </div>
  );

  return (
    <div
      data-testid="ocr-comparison-modal"
      className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                So sánh Mistral OCR và Gemini Vision
              </h3>
              <p className="text-xs text-slate-500">
                Đo độ chính xác dấu tiếng Việt, thời gian và chi phí trên cùng 1 trang sách.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng so sánh"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="compare-page-select"
                className="text-xs font-semibold text-slate-700"
              >
                Chọn trang thử nghiệm:
              </label>
              <select
                id="compare-page-select"
                value={targetPage?.pageNumber ?? 1}
                onChange={(e) => setSelectedPageNumber(Number(e.target.value))}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
              >
                {imagePages.map((p) => (
                  <option key={p.id} value={p.pageNumber}>
                    Trang {p.pageNumber} — {p.sourceFileName}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="default"
              size="sm"
              data-testid="run-ocr-comparison-btn"
              disabled={!targetPage || isComparing}
              onClick={handleRunCompare}
            >
              {isComparing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang chạy đối chiếu...
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4" />
                  Chạy so sánh ngay
                </>
              )}
            </Button>
          </div>

          {compareError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {compareError}
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900">
                {result.summaryVi}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {renderProviderColumn(
                  'Mistral OCR',
                  result.mistral,
                  result.recommendedProvider === 'mistral'
                )}
                {renderProviderColumn(
                  'Gemini Vision',
                  result.gemini,
                  result.recommendedProvider === 'gemini'
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
