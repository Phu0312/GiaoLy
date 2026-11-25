import { UploadedSourcePage } from '@/types/aiQuiz';
import { OcrWordInfo, RawOcrInput } from './ocrQualityEvaluator';

function loadImageForOcr(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh cho OCR.'));
    img.src = src;
  });
}

/**
 * Enhances grayscale contrast slightly to help Tesseract read curved book
 * photos while keeping original color image untouched for Vision fallback.
 */
async function preprocessImageForOcr(dataUrl: string): Promise<string> {
  try {
    const img = await loadImageForOcr(dataUrl);
    const w = img.naturalWidth || 1200;
    const h = img.naturalHeight || 1600;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;

    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Mild S-curve contrast boost around mid-tone 135
      const contrasted = Math.max(0, Math.min(255, (gray - 135) * 1.25 + 135));
      d[i] = contrasted;
      d[i + 1] = contrasted;
      d[i + 2] = contrasted;
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return dataUrl;
  }
}

export interface TesseractWorkerLike {
  recognize: (image: string) => Promise<{
    data: {
      text?: string;
      confidence?: number;
      words?: Array<{ text?: string; confidence?: number }>;
    };
  }>;
  terminate: () => Promise<unknown>;
}

export type OcrRunnerFn = (
  page: UploadedSourcePage,
  onProgress?: (label: string) => void
) => Promise<RawOcrInput>;

export async function createTesseractBatchRunner(
  onProgress?: (label: string) => void
): Promise<{
  runPage: OcrRunnerFn;
  dispose: () => Promise<void>;
}> {
  if (
    typeof navigator !== 'undefined' &&
    /jsdom/i.test(navigator.userAgent || '')
  ) {
    return {
      runPage: async () => ({ text: '', confidence: 0, words: [] }),
      dispose: async () => {},
    };
  }

  let worker: TesseractWorkerLike | null = null;
  let initFailed = false;

  const ensureWorker = async (): Promise<TesseractWorkerLike | null> => {
    if (initFailed) return null;
    if (worker) return worker;

    try {
      onProgress?.('Đang tải bộ nhận diện chữ tiếng Việt (Tesseract)...');
      const { createWorker } = await import('tesseract.js');
      const created = await createWorker(['vie', 'eng'], 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            onProgress?.(
              `Đang OCR tiếng Việt (${Math.round(m.progress * 100)}%)...`
            );
          }
        },
      });
      worker = created as unknown as TesseractWorkerLike;
      return worker;
    } catch {
      initFailed = true;
      return null;
    }
  };

  return {
    runPage: async (page: UploadedSourcePage, pageProgressCb) => {
      const w = await ensureWorker();
      if (!w || !page.imageDataUrl) {
        return { text: '', confidence: 0, words: [] };
      }
      pageProgressCb?.(`Đang chạy OCR tiếng Việt trang ${page.pageNumber}...`);
      try {
        const prepared = await preprocessImageForOcr(page.imageDataUrl);
        const result = await w.recognize(prepared);
        const words: OcrWordInfo[] = Array.isArray(result.data.words)
          ? result.data.words.map((wd) => ({
              text: wd.text || '',
              confidence: Number(wd.confidence ?? 0),
            }))
          : [];
        return {
          text: result.data.text || '',
          confidence: Number(result.data.confidence ?? 0),
          words,
        };
      } catch {
        return { text: '', confidence: 0, words: [] };
      }
    },
    dispose: async () => {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // Ignore worker cleanup errors
        }
        worker = null;
      }
    },
  };
}
