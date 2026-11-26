import PptxGenJS from 'pptxgenjs';
import { SlideDeck } from '@/types/slides';

const palette = {
  bright: { accent: '2563EB', light: 'EFF6FF', text: '172554' },
  calm: { accent: '047857', light: 'ECFDF5', text: '064E3B' },
  simple: { accent: '334155', light: 'F8FAFC', text: '0F172A' },
};

async function imageAsPng(dataUrl: string): Promise<string> {
  if (dataUrl.startsWith('data:image/png;base64,')) return dataUrl;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth || 640;
      canvas.height = image.naturalHeight || 480;
      const context = canvas.getContext('2d');
      if (!context) { reject(new Error('Không thể chuyển ảnh sang PNG.')); return; }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('Ảnh minh họa không đọc được.'));
    image.src = dataUrl;
  });
}

export async function buildPptxBlob(deck: SlideDeck): Promise<Blob> {
  if (!deck.slides.length || deck.slides.length !== deck.slideCount) throw new Error('Cần tạo đủ slide trước khi xuất PowerPoint.');
  if (!deck.outlineApproved) throw new Error('Cần duyệt dàn ý trước khi xuất PowerPoint.');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Bé Vui Học Giáo Lý';
  pptx.subject = 'Bài trình chiếu giáo lý';
  pptx.title = deck.title;
  const color = palette[deck.style];
  for (const [index, content] of deck.slides.entries()) {
    if (!content.title.trim() || !content.body.trim()) throw new Error(`Slide ${index + 1} còn thiếu nội dung.`);
    if (content.title.length > 100 || content.body.length > 350) throw new Error(`Slide ${index + 1} quá dài. Hãy rút gọn chữ trước khi xuất.`);
    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.22, line: { color: color.accent }, fill: { color: color.accent } });
    slide.addText(content.title, { x: 0.8, y: 0.65, w: 11.7, h: 1.0, fontFace: 'Arial', fontSize: 34,
      bold: true, color: color.text, margin: 0, fit: 'shrink', breakLine: false });
    const hasImage = Boolean(content.imageDataUrl);
    slide.addShape(pptx.ShapeType.roundRect, { x: 0.75, y: 1.95, w: hasImage ? 6.15 : 11.8, h: 4.5,
      line: { color: color.light }, fill: { color: color.light } });
    const bodyFontSize = hasImage
      ? (content.body.length > 220 ? 20 : content.body.length > 140 ? 24 : 28)
      : (content.body.length > 250 ? 23 : content.body.length > 150 ? 26 : 30);
    slide.addText(content.body, { x: 1.08, y: 2.25, w: hasImage ? 5.5 : 11.1, h: 3.9, fontFace: 'Arial',
      fontSize: bodyFontSize,
      color: color.text, margin: 0.08, valign: 'middle', breakLine: false, fit: 'shrink',
      paraSpaceAfter: 12 });
    if (content.imageDataUrl) {
      const png = await imageAsPng(content.imageDataUrl);
      slide.addImage({ data: png, x: 7.35, y: 2.0, w: 5.15, h: 4.35, altText: 'Hình minh họa do giáo lý viên cung cấp' });
    }
    slide.addText(`${index + 1} / ${deck.slides.length}`, { x: 11.6, y: 6.9, w: 0.9, h: 0.25,
      fontFace: 'Arial', fontSize: 12, color: '64748B', align: 'right', margin: 0 });
  }
  const result = await pptx.write({ outputType: 'blob', compression: true });
  return result instanceof Blob ? result : new Blob([result as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}

export function downloadPptx(blob: Blob, title: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url;
  link.download = `${title.replace(/[\\/:*?"<>|]/g, '').trim() || 'Bai_trinh_chieu'}.pptx`;
  document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}
