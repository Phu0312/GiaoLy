import { UploadedSourcePage } from '@/types/aiQuiz';
import { JPEG_QUALITY } from './documentProcessor';

export interface StitchingSuitability {
  canStitch: boolean;
  reason: string;
  projectedHeightPerPage: number;
}

const MAX_STITCHED_CANVAS_EDGE = 1800;
const MIN_READABLE_PAGE_HEIGHT = 820;

/**
 * Evaluates whether two pages can be vertically stitched without degrading
 * Vietnamese diacritics. Dense or wide dual-column book photos must NOT be stitched.
 */
export function evaluateStitchingSuitability(
  pageA: Pick<UploadedSourcePage, 'width' | 'height' | 'isBlurryWarning'>,
  pageB: Pick<UploadedSourcePage, 'width' | 'height' | 'isBlurryWarning'>
): StitchingSuitability {
  if (pageA.isBlurryWarning || pageB.isBlurryWarning) {
    return {
      canStitch: false,
      reason: 'Một trong hai trang có cảnh báo mờ nên cần gửi riêng để giữ độ nét tối đa.',
      projectedHeightPerPage: 0,
    };
  }

  const ratioA = pageA.width / Math.max(1, pageA.height);
  const ratioB = pageB.width / Math.max(1, pageB.height);
  if (ratioA > 0.9 || ratioB > 0.9) {
    return {
      canStitch: false,
      reason: 'Trang ảnh khổ ngang hoặc chụp 2 trang sách đôi; ghép dọc sẽ làm nhỏ chữ và giảm độ chính xác.',
      projectedHeightPerPage: 0,
    };
  }

  const maxWidth = Math.max(pageA.width, pageB.width);
  const scaleA = maxWidth / Math.max(1, pageA.width);
  const scaleB = maxWidth / Math.max(1, pageB.width);
  const totalUnscaledH =
    Math.round(pageA.height * scaleA) + Math.round(pageB.height * scaleB) + 24;

  const finalScale = Math.min(1, MAX_STITCHED_CANVAS_EDGE / totalUnscaledH);
  const projectedHeightPerPage = Math.round(
    Math.min(pageA.height * scaleA, pageB.height * scaleB) * finalScale
  );

  if (projectedHeightPerPage < MIN_READABLE_PAGE_HEIGHT) {
    return {
      canStitch: false,
      reason: `Chiều cao sau ghép (${projectedHeightPerPage}px/trang) thấp hơn ngưỡng ${MIN_READABLE_PAGE_HEIGHT}px nên không ghép để bảo vệ dấu tiếng Việt.`,
      projectedHeightPerPage,
    };
  }

  return {
    canStitch: true,
    reason: 'Đủ mật độ điểm ảnh để ghép 2 trang dọc an toàn.',
    projectedHeightPerPage,
  };
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh để ghép.'));
    img.src = src;
  });
}

export async function stitchTwoPagesVertically(
  pageA: UploadedSourcePage,
  pageB: UploadedSourcePage
): Promise<string> {
  const [imgA, imgB] = await Promise.all([
    loadImg(pageA.imageDataUrl),
    loadImg(pageB.imageDataUrl),
  ]);

  const targetWidth = Math.min(
    1200,
    Math.max(imgA.naturalWidth || pageA.width, imgB.naturalWidth || pageB.width)
  );
  const hA = Math.round(
    (imgA.naturalHeight || pageA.height) *
      (targetWidth / Math.max(1, imgA.naturalWidth || pageA.width))
  );
  const hB = Math.round(
    (imgB.naturalHeight || pageB.height) *
      (targetWidth / Math.max(1, imgB.naturalWidth || pageB.width))
  );

  const divider = 24;
  const rawTotalH = hA + hB + divider;
  const scale = Math.min(1, MAX_STITCHED_CANVAS_EDGE / rawTotalH);

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetWidth * scale));
  canvas.height = Math.max(1, Math.round(rawTotalH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return pageA.imageDataUrl;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const drawHA = Math.round(hA * scale);
  const drawDivider = Math.round(divider * scale);
  const drawHB = Math.round(hB * scale);

  ctx.drawImage(imgA, 0, 0, canvas.width, drawHA);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, drawHA, canvas.width, drawDivider);
  ctx.drawImage(imgB, 0, drawHA + drawDivider, canvas.width, drawHB);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
