import {
  ExtractedContentBlock,
  ExtractedPageResult,
  SourceMimeType,
  UploadedSourcePage,
} from '@/types/aiQuiz';

export const ALLOWED_IMAGE_MIME_TYPES: readonly SourceMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];
export const ALLOWED_PDF_MIME = 'application/pdf';
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_TOTAL_PAGES = 20;
export const RESIZE_MAX_EDGE = 1600;
export const THUMBNAIL_MAX_EDGE = 360;
export const JPEG_QUALITY = 0.82;
export const BLUR_WARNING_THRESHOLD = 45;
export const PDF_TEXT_LAYER_MIN_CHARS = 40;

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

export async function computeContentHash(content: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const encoder = new TextEncoder();
    const buf = await globalThis.crypto.subtle.digest(
      'SHA-256',
      encoder.encode(content)
    );
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic FNV-1a fallback when SubtleCrypto is unavailable
  let h1 = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) {
    h1 ^= content.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv-${(h1 >>> 0).toString(16).padStart(8, '0')}-${content.length}`;
}

export function isSupportedImageFile(file: Pick<File, 'type' | 'name'>): boolean {
  const mime = (file.type || '').toLowerCase();
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
    return true;
  }
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

export function isPdfFile(file: Pick<File, 'type' | 'name'>): boolean {
  const mime = (file.type || '').toLowerCase();
  if (mime === ALLOWED_PDF_MIME) return true;
  return /\.pdf$/i.test(file.name);
}

export function validateUploadFiles(
  files: File[],
  existingPageCount: number
): { validFiles: File[]; errors: string[] } {
  const validFiles: File[] = [];
  const errors: string[] = [];

  if (existingPageCount >= MAX_TOTAL_PAGES) {
    errors.push(
      `Đã đạt tối đa ${MAX_TOTAL_PAGES} trang tài liệu cho một lần tạo bộ câu hỏi.`
    );
    return { validFiles, errors };
  }

  for (const file of files) {
    if (file.size <= 0) {
      errors.push(`Tệp "${file.name}" bị rỗng hoặc bị hỏng.`);
      continue;
    }

    if (isPdfFile(file)) {
      if (file.size > MAX_PDF_FILE_BYTES) {
        errors.push(
          `Tệp PDF "${file.name}" vượt quá giới hạn 25 MB. Hãy chia nhỏ tệp PDF trước khi tải lên.`
        );
        continue;
      }
      validFiles.push(file);
      continue;
    }

    if (isSupportedImageFile(file)) {
      if (file.size > MAX_IMAGE_FILE_BYTES) {
        errors.push(
          `Ảnh "${file.name}" vượt quá giới hạn 10 MB mỗi ảnh.`
        );
        continue;
      }
      validFiles.push(file);
      continue;
    }

    errors.push(
      `Tệp "${file.name}" không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WebP hoặc PDF.`
    );
  }

  return { validFiles, errors };
}

/**
 * Estimates image sharpness using discrete Laplacian variance on luma values.
 * Low variance (< BLUR_WARNING_THRESHOLD) indicates likely motion blur or out-of-focus text.
 */
export function computeBlurScoreFromImageData(
  data: Uint8ClampedArray | number[],
  width: number,
  height: number
): number {
  if (width < 4 || height < 4 || data.length < width * height * 4) {
    return 100;
  }

  const luma = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    luma[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = y * width + x;
      const lap =
        luma[c - width] +
        luma[c + width] +
        luma[c - 1] +
        luma[c + 1] -
        4 * luma[c];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 100;
  const mean = sum / count;
  const variance = Math.max(0, sumSq / count - mean * mean);
  return Math.round(variance * 10) / 10;
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp từ thiết bị.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string, timeoutMs = 4000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (
      typeof navigator !== 'undefined' &&
      /jsdom/i.test(navigator.userAgent || '')
    ) {
      reject(new Error('Image decoding unavailable in jsdom'));
      return;
    }

    const img = new Image();
    const timer = window.setTimeout(() => {
      reject(new Error('Hết thời gian giải mã ảnh.'));
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Không thể giải mã tệp ảnh này.'));
    };
    img.src = src;
  });
}

function createScaledCanvasFromSource(
  source: HTMLImageElement | HTMLCanvasElement,
  srcWidth: number,
  srcHeight: number,
  maxEdge: number,
  rotationDeg = 0
): { dataUrl: string; width: number; height: number; blurScore: number } {
  const normalizedRot = ((rotationDeg % 360) + 360) % 360;
  const scale = Math.min(1, maxEdge / Math.max(srcWidth, srcHeight));
  const scaledW = Math.max(1, Math.round(srcWidth * scale));
  const scaledH = Math.max(1, Math.round(srcHeight * scale));

  const outW =
    normalizedRot === 90 || normalizedRot === 270 ? scaledH : scaledW;
  const outH =
    normalizedRot === 90 || normalizedRot === 270 ? scaledW : scaledH;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', width: outW, height: outH, blurScore: 100 };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((normalizedRot * Math.PI) / 180);
  ctx.drawImage(source, -scaledW / 2, -scaledH / 2, scaledW, scaledH);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

  // Measure sharpness on a small central sample (<= 320px wide) to keep it fast
  let blurScore = 100;
  try {
    const sampleScale = Math.min(1, 240 / Math.max(outW, outH));
    const sw = Math.max(8, Math.round(outW * sampleScale));
    const sh = Math.max(8, Math.round(outH * sampleScale));
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    const sCtx = sampleCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, sw, sh);
      const imgData = sCtx.getImageData(0, 0, sw, sh);
      blurScore = computeBlurScoreFromImageData(imgData.data, sw, sh);
    }
  } catch {
    blurScore = 100;
  }

  return { dataUrl, width: outW, height: outH, blurScore };
}

function makePageId(): string {
  return `page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function processImageFile(
  file: File,
  pageNumber: number
): Promise<UploadedSourcePage> {
  const rawDataUrl = await readFileAsDataUrl(file);
  let imageDataUrl = rawDataUrl;
  let thumbnailDataUrl = rawDataUrl;
  let width = 1200;
  let height = 1600;
  let blurScore = 100;
  let mimeType: SourceMimeType = 'image/jpeg';

  try {
    const img = await loadImageElement(rawDataUrl);
    const full = createScaledCanvasFromSource(
      img,
      img.naturalWidth || 1200,
      img.naturalHeight || 1600,
      RESIZE_MAX_EDGE,
      0
    );
    const thumb = createScaledCanvasFromSource(
      img,
      img.naturalWidth || 1200,
      img.naturalHeight || 1600,
      THUMBNAIL_MAX_EDGE,
      0
    );
    if (full.dataUrl) {
      imageDataUrl = full.dataUrl;
      width = full.width;
      height = full.height;
      blurScore = full.blurScore;
      mimeType = 'image/jpeg';
    }
    if (thumb.dataUrl) {
      thumbnailDataUrl = thumb.dataUrl;
    }
  } catch {
    // Fallback gracefully in environments without full canvas rendering (e.g. jsdom tests)
    if (file.type === 'image/png') mimeType = 'image/png';
    else if (file.type === 'image/webp') mimeType = 'image/webp';
  }

  const contentHash = await computeContentHash(imageDataUrl);
  return {
    id: makePageId(),
    pageNumber,
    sourceFileName: file.name,
    sourceType: 'image',
    mimeType,
    imageDataUrl,
    thumbnailDataUrl,
    width,
    height,
    rotation: 0,
    blurScore,
    isBlurryWarning: blurScore < BLUR_WARNING_THRESHOLD,
    extractionMode: 'vision',
    contentHash,
    byteSize: estimateDataUrlBytes(imageDataUrl) || file.size,
  };
}

export async function rotateUploadedPage(
  page: UploadedSourcePage,
  deltaDegrees = 90
): Promise<UploadedSourcePage> {
  const nextRotation = (((page.rotation + deltaDegrees) % 360) + 360) % 360;
  if (!page.imageDataUrl) {
    return { ...page, rotation: nextRotation };
  }

  try {
    const img = await loadImageElement(page.imageDataUrl);
    const rotated = createScaledCanvasFromSource(
      img,
      img.naturalWidth || page.width,
      img.naturalHeight || page.height,
      RESIZE_MAX_EDGE,
      deltaDegrees
    );
    const thumb = createScaledCanvasFromSource(
      img,
      img.naturalWidth || page.width,
      img.naturalHeight || page.height,
      THUMBNAIL_MAX_EDGE,
      deltaDegrees
    );

    const nextImageDataUrl = rotated.dataUrl || page.imageDataUrl;
    const contentHash = await computeContentHash(nextImageDataUrl);
    return {
      ...page,
      mimeType: 'image/jpeg',
      imageDataUrl: nextImageDataUrl,
      thumbnailDataUrl: thumb.dataUrl || nextImageDataUrl,
      width: rotated.width,
      height: rotated.height,
      rotation: nextRotation,
      contentHash,
      byteSize: estimateDataUrlBytes(nextImageDataUrl) || page.byteSize,
    };
  } catch {
    return { ...page, rotation: nextRotation };
  }
}

export async function processPdfFile(
  file: File,
  startPageNumber: number,
  maxRemainingPages: number,
  onProgress?: (current: number, total: number) => void
): Promise<{ pages: UploadedSourcePage[]; warnings: string[] }> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

  const warnings: string[] = [];
  const totalPagesToRead = Math.min(pdfDoc.numPages, Math.max(0, maxRemainingPages));
  if (pdfDoc.numPages > maxRemainingPages) {
    warnings.push(
      `Tệp "${file.name}" có ${pdfDoc.numPages} trang, hệ thống chỉ lấy ${maxRemainingPages} trang đầu để không vượt giới hạn ${MAX_TOTAL_PAGES} trang.`
    );
  }

  const pages: UploadedSourcePage[] = [];
  for (let pdfPageIndex = 1; pdfPageIndex <= totalPagesToRead; pdfPageIndex++) {
    onProgress?.(pdfPageIndex, totalPagesToRead);
    const pdfPage = await pdfDoc.getPage(pdfPageIndex);

    // Extract embedded text layer first
    let extractedText = '';
    try {
      const textContent = await pdfPage.getTextContent();
      const parts: string[] = [];
      for (const item of textContent.items as Array<{ str?: string; hasEOL?: boolean }>) {
        if (typeof item.str === 'string') {
          parts.push(item.str);
          if (item.hasEOL) parts.push('\n');
          else parts.push(' ');
        }
      }
      extractedText = parts
        .join('')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    } catch {
      extractedText = '';
    }

    const compactLen = extractedText.replace(/\s+/g, '').length;
    const isTextLayer = compactLen >= PDF_TEXT_LAYER_MIN_CHARS;

    const viewport = pdfPage.getViewport({ scale: isTextLayer ? 1.2 : 1.75 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');

    let imageDataUrl = '';
    let thumbnailDataUrl = '';
    let width = canvas.width;
    let height = canvas.height;
    let blurScore = 100;

    if (ctx) {
      await pdfPage.render({ canvas, canvasContext: ctx, viewport }).promise;
      const full = createScaledCanvasFromSource(
        canvas,
        canvas.width,
        canvas.height,
        isTextLayer ? 960 : RESIZE_MAX_EDGE,
        0
      );
      const thumb = createScaledCanvasFromSource(
        canvas,
        canvas.width,
        canvas.height,
        THUMBNAIL_MAX_EDGE,
        0
      );
      imageDataUrl = full.dataUrl;
      thumbnailDataUrl = thumb.dataUrl || full.dataUrl;
      width = full.width;
      height = full.height;
      blurScore = full.blurScore;
    }

    const pageNumber = startPageNumber + pages.length;
    const contentHash = await computeContentHash(
      isTextLayer ? `pdf-text:${extractedText}` : imageDataUrl
    );

    pages.push({
      id: makePageId(),
      pageNumber,
      sourceFileName: file.name,
      sourceType: 'pdf',
      originalPdfPage: pdfPageIndex,
      mimeType: 'image/jpeg',
      imageDataUrl,
      thumbnailDataUrl,
      width,
      height,
      rotation: 0,
      blurScore,
      isBlurryWarning: !isTextLayer && blurScore < BLUR_WARNING_THRESHOLD,
      extractedPdfText: isTextLayer ? extractedText : undefined,
      extractionMode: isTextLayer ? 'pdf_text' : 'vision',
      contentHash,
      byteSize: estimateDataUrlBytes(imageDataUrl),
    });
  }

  return { pages, warnings };
}

export function buildLocalExtractedPageFromPdfText(
  page: UploadedSourcePage
): ExtractedPageResult {
  const raw = (page.extractedPdfText || '').trim();
  const paragraphs = raw
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n+/g, ' ').trim())
    .filter(Boolean);

  const linesFallback =
    paragraphs.length > 0
      ? paragraphs
      : raw
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean);

  const lessonTitle =
    linesFallback[0]?.slice(0, 120) ||
    `Trang ${page.pageNumber} (${page.sourceFileName})`;

  const blocks: ExtractedContentBlock[] = linesFallback.map((text, idx) => ({
    id: `p${page.pageNumber}-b${idx + 1}`,
    pageNumber: page.pageNumber,
    kind: idx === 0 && text.length < 120 ? 'title' : 'paragraph',
    text: text.slice(0, 3800),
    needsReview: false,
  }));

  const mainSummary = linesFallback.slice(0, 2).join(' ').slice(0, 500);

  return {
    pageNumber: page.pageNumber,
    lessonTitle,
    mainSummary,
    blocks,
    keyPoints: [],
    catechismTerms: [],
    quotes: [],
    uncertainSegments: [],
    hasUnreadableParts: false,
    extractionSource: 'pdf_text',
  };
}

export function reindexPages(
  pages: UploadedSourcePage[]
): UploadedSourcePage[] {
  return pages.map((p, index) => ({
    ...p,
    pageNumber: index + 1,
  }));
}
