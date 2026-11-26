import { LessonSlide, SlideDeck } from '@/types/slides';
import { SlideTemplateSpec } from './slideTemplates';

export interface SlideIssue {
  code: 'source' | 'duplicate' | 'length' | 'title' | 'image' | 'contrast' | 'fallback' | 'overflow' | 'activity';
  message: string;
  severity: 'error' | 'warning';
}

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function reviewSlide(
  slide: LessonSlide,
  index: number,
  deck: SlideDeck,
  sourceTexts: Record<string, string>,
  template: SlideTemplateSpec
): SlideIssue[] {
  const issues: SlideIssue[] = [];
  const source = sourceTexts[slide.sourceLessonId];
  if (!source || !slide.sourceExcerpt.trim() || !normalize(source).includes(normalize(slide.sourceExcerpt))) {
    issues.push({ code: 'source', severity: 'error', message: 'Chưa đối chiếu được câu nguồn.' });
  }
  if (slide.generatedFromSource) {
    issues.push({ code: 'fallback', severity: 'warning', message: 'AI chưa soạn được slide này; đang dùng câu nguồn. Nên tạo lại riêng slide.' });
  }
  if (slide.activityKind && !slide.activityAnswer?.trim()) {
    issues.push({ code: 'activity', severity: 'warning', message: 'Hoạt động chưa có gợi ý trả lời trong ghi chú giáo lý viên.' });
  }
  if (slide.title.trim().length > 70) {
    issues.push({ code: 'title', severity: 'warning', message: 'Tiêu đề dài, có thể bị thu nhỏ khi trình chiếu.' });
  }
  if (slide.body.trim().length > 240 || slide.body.split(/\n/).filter(Boolean).length > 5) {
    issues.push({ code: 'length', severity: 'warning', message: 'Nhiều chữ; nên chia ý hoặc rút ngắn để dễ đọc trên máy chiếu.' });
  }
  const charsPerLine = slide.imageDataUrl && !slide.imageDisabled ? 35 : 62;
  const visualLines = slide.body.split(/\n/).reduce((count, line) => count + Math.max(1, Math.ceil(line.length / charsPerLine)), 0);
  if (visualLines > 7) {
    issues.push({ code: 'overflow', severity: 'warning', message: 'Chữ có nguy cơ bị thu nhỏ hoặc cắt trong bản xem trước; hãy chia thành nhiều slide.' });
  }
  if (slide.imageDataUrl && !slide.imageDisabled && !slide.imageDataUrl.startsWith('data:image/')) {
    issues.push({ code: 'image', severity: 'warning', message: 'Ảnh không đúng định dạng để xuất PowerPoint.' });
  }
  const body = normalize(slide.body);
  const bodyTokens = new Set(body.split(' ').filter((token) => token.length > 2));
  if (body.length >= 30 && deck.slides.some((other, otherIndex) => {
    if (otherIndex >= index) return false;
    const previous = normalize(other.body);
    if (previous === body) return true;
    const previousTokens = new Set(previous.split(' ').filter((token) => token.length > 2));
    const shared = [...bodyTokens].filter((token) => previousTokens.has(token)).length;
    return shared >= 8 && shared / Math.max(bodyTokens.size, previousTokens.size) >= 0.82;
  })) {
    issues.push({ code: 'duplicate', severity: 'warning', message: 'Nội dung trùng với một slide trước.' });
  }
  if (contrastRatio(template.bodyHex, template.secondarySurfaceHex) < 4.5 || contrastRatio(template.headingHex, template.bgHex) < 4.5) {
    issues.push({ code: 'contrast', severity: 'warning', message: 'Tương phản chữ và nền thấp; nên chọn mẫu khác.' });
  }
  return issues;
}
