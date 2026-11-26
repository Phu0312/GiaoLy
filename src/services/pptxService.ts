import type PptxGenJS from 'pptxgenjs';
import { LessonSlide, SlideDeck } from '@/types/slides';
import {
  inferSlideLayout,
  resolveSlideTemplate,
  SLIDE_LAYOUT_LABELS,
  SlideTemplateSpec,
  splitKeyPoints,
  splitQaBody,
} from '@/features/slides/slideTemplates';

async function imageAsPng(dataUrl: string): Promise<string> {
  if (dataUrl.startsWith('data:image/png;base64,')) return dataUrl;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth || 640;
      canvas.height = image.naturalHeight || 480;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Không thể chuyển ảnh sang PNG.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('Ảnh minh họa không đọc được.'));
    image.src = dataUrl;
  });
}

function addTemplateBackdrop(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  spec: SlideTemplateSpec,
  slideNumber: number,
  totalSlides: number,
  deckTitle: string
): void {
  slide.background = { color: spec.bgHex };

  switch (spec.id) {
    case 'little-angel': {
      // Soft sky pastel top band + fluffy clouds & golden stars
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.333,
        h: 0.42,
        fill: { color: 'DCEFF8' },
        line: { color: 'DCEFF8' },
      });
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 10.9,
        y: 0.16,
        w: 1.5,
        h: 0.55,
        fill: { color: 'FFFFFF' },
        line: { color: 'FFFFFF' },
      });
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 11.75,
        y: 0.24,
        w: 1.15,
        h: 0.46,
        fill: { color: 'FFFFFF' },
        line: { color: 'FFFFFF' },
      });
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 10.45,
        y: 0.28,
        w: 0.22,
        h: 0.22,
        fill: { color: 'F5DE9B' },
        line: { color: 'C7A46A', width: 1 },
      });
      break;
    }

    case 'bible-storybook': {
      // Classic antique storybook inner page with double gold frame & crimson ribbon
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.32,
        y: 0.28,
        w: 12.69,
        h: 6.94,
        rectRadius: 0.12,
        fill: { color: spec.surfaceHex },
        line: { color: spec.borderHex, width: 2 },
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.44,
        y: 0.4,
        w: 12.45,
        h: 6.7,
        rectRadius: 0.08,
        fill: { color: spec.surfaceHex, transparency: 100 },
        line: { color: 'E5D2B5', width: 1 },
      });
      // Crimson bookmark ribbon at top-right
      slide.addShape(pptx.ShapeType.rect, {
        x: 12.15,
        y: 0.28,
        w: 0.34,
        h: 0.72,
        fill: { color: 'A84448' },
        line: { color: 'A84448' },
      });
      break;
    }

    case 'advent': {
      // Reverent Advent plum header strip + 4 miniature Advent candles in top-right
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.333,
        h: 0.24,
        fill: { color: '5E4382' },
        line: { color: '5E4382' },
      });
      const candleColors = ['7D5BA6', '7D5BA6', 'DFA2B0', '7D5BA6'];
      candleColors.forEach((cHex, i) => {
        const cx = 11.55 + i * 0.28;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: cx,
          y: 0.42,
          w: 0.16,
          h: 0.42,
          rectRadius: 0.04,
          fill: { color: cHex },
          line: { color: cHex },
        });
        slide.addShape(pptx.ShapeType.ellipse, {
          x: cx + 0.03,
          y: 0.29,
          w: 0.1,
          h: 0.12,
          fill: { color: 'F2C94C' },
          line: { color: 'F2C94C' },
        });
      });
      break;
    }

    case 'easter': {
      // Radiant Easter gold sunrise bar + sage green botanical ribbon
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.333,
        h: 0.2,
        fill: { color: 'F5DE9B' },
        line: { color: 'F5DE9B' },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0.2,
        w: 13.333,
        h: 0.08,
        fill: { color: 'C7D9B7' },
        line: { color: 'C7D9B7' },
      });
      // Subtle sunrise glow circle top-right
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 11.45,
        y: 0.36,
        w: 1.1,
        h: 1.1,
        fill: { color: 'FDF1C8' },
        line: { color: 'F5DE9B', width: 1 },
      });
      break;
    }
    default: {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: 13.333, h: 0.18,
        fill: { color: spec.accentHex }, line: { color: spec.accentHex },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0.18, w: 13.333, h: 0.08,
        fill: { color: spec.accentSoftHex }, line: { color: spec.accentSoftHex },
      });
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 11.65, y: 0.36, w: 0.7, h: 0.7,
        fill: { color: spec.accentSoftHex }, line: { color: spec.borderHex, width: 1 },
      });
    }
  }

  // Footer: Deck title + Slide Counter
  slide.addText(deckTitle, {
    x: 0.8,
    y: 6.92,
    w: 9.2,
    h: 0.28,
    fontFace: spec.bodyFontPptx,
    fontSize: 11,
    color: spec.mutedHex,
    margin: 0,
    fit: 'shrink',
  });

  slide.addText(`${slideNumber} / ${totalSlides}`, {
    x: 11.2,
    y: 6.92,
    w: 1.35,
    h: 0.28,
    fontFace: spec.bodyFontPptx,
    fontSize: 11,
    bold: true,
    color: spec.mutedHex,
    align: 'right',
    margin: 0,
  });
}

function addLayoutBadge(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  spec: SlideTemplateSpec,
  label: string,
  x = 0.8,
  y = 0.56
): void {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: 2.45,
    h: 0.36,
    rectRadius: 0.18,
    fill: { color: spec.accentHex },
    line: { color: spec.accentHex },
  });
  slide.addText(label.toUpperCase(), {
    x,
    y,
    w: 2.45,
    h: 0.36,
    fontFace: spec.bodyFontPptx,
    fontSize: 10.5,
    bold: true,
    color: spec.badgeTextHex,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
}

async function renderSlideByLayout(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  spec: SlideTemplateSpec,
  content: LessonSlide,
  index: number,
  total: number
): Promise<void> {
  const layout = inferSlideLayout(content, index, total);
  const badgeLabel = content.activityKind
    ? { warmup: 'Khởi động', discussion: 'Thảo luận', review: 'Ôn tập' }[content.activityKind]
    : SLIDE_LAYOUT_LABELS[layout].label;
  const pngData = content.imageDataUrl && !content.imageDisabled
    ? await imageAsPng(content.imageDataUrl)
    : null;

  if (layout === 'title') {
    addLayoutBadge(pptx, slide, spec, badgeLabel, pngData ? 0.85 : 5.44, 0.72);

    if (pngData) {
      slide.addText(content.title, {
        x: 0.85,
        y: 1.32,
        w: 6.65,
        h: 1.95,
        fontFace: spec.titleFontPptx,
        fontSize: content.title.length > 55 ? 32 : 38,
        bold: true,
        color: spec.headingHex,
        valign: 'middle',
        margin: 0,
        fit: 'shrink',
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.85,
        y: 3.55,
        w: 6.65,
        h: 2.55,
        rectRadius: 0.16,
        fill: { color: spec.secondarySurfaceHex },
        line: { color: spec.borderHex, width: 1.2 },
      });
      slide.addText(content.body, {
        x: 1.12,
        y: 3.78,
        w: 6.1,
        h: 2.1,
        fontFace: spec.bodyFontPptx,
        fontSize: content.body.length > 180 ? 20 : 23,
        color: spec.bodyHex,
        valign: 'middle',
        margin: 0.05,
        fit: 'shrink',
      });
      slide.addImage({
        data: pngData,
        x: 7.85,
        y: 1.15,
        w: 4.65,
        h: 4.95,
        sizing: { type: 'contain', w: 4.65, h: 4.95 },
        altText: content.title,
      });
    } else {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 1.15,
        y: 1.38,
        w: 11.03,
        h: 4.95,
        rectRadius: 0.2,
        fill: { color: spec.secondarySurfaceHex },
        line: { color: spec.borderHex, width: 1.5 },
      });
      slide.addText(content.title, {
        x: 1.6,
        y: 1.75,
        w: 10.13,
        h: 1.85,
        fontFace: spec.titleFontPptx,
        fontSize: content.title.length > 55 ? 34 : 40,
        bold: true,
        color: spec.headingHex,
        align: 'center',
        valign: 'middle',
        margin: 0,
        fit: 'shrink',
      });
      slide.addText(content.body, {
        x: 1.85,
        y: 3.75,
        w: 9.63,
        h: 2.15,
        fontFace: spec.bodyFontPptx,
        fontSize: content.body.length > 180 ? 21 : 25,
        color: spec.bodyHex,
        align: 'center',
        valign: 'middle',
        margin: 0,
        fit: 'shrink',
      });
    }
    return;
  }

  if (layout === 'scripture') {
    addLayoutBadge(pptx, slide, spec, badgeLabel, 0.85, 0.56);
    slide.addText(content.title, {
      x: 0.85,
      y: 1.05,
      w: 11.6,
      h: 0.82,
      fontFace: spec.titleFontPptx,
      fontSize: 30,
      bold: true,
      color: spec.headingHex,
      margin: 0,
      fit: 'shrink',
    });

    const boxW = pngData ? 7.05 : 11.6;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: 2.02,
      w: boxW,
      h: 4.48,
      rectRadius: 0.18,
      fill: { color: spec.secondarySurfaceHex },
      line: { color: spec.accentHex, width: 1.8 },
    });
    slide.addText(`“${content.body.replace(/^[“"]+|[”"]+$/g, '')}”`, {
      x: 1.2,
      y: 2.28,
      w: boxW - 0.7,
      h: 3.95,
      fontFace: spec.titleFontPptx,
      fontSize: content.body.length > 210 ? 21 : 25,
      italic: true,
      color: spec.headingHex,
      valign: 'middle',
      align: pngData ? 'left' : 'center',
      margin: 0.06,
      fit: 'shrink',
    });

    if (pngData) {
      slide.addImage({
        data: pngData,
        x: 8.2,
        y: 2.02,
        w: 4.3,
        h: 4.48,
        sizing: { type: 'contain', w: 4.3, h: 4.48 },
        altText: content.title,
      });
    }
    return;
  }

  if (layout === 'qa') {
    addLayoutBadge(pptx, slide, spec, badgeLabel, 0.85, 0.56);
    slide.addText(content.title, {
      x: 0.85,
      y: 1.04,
      w: 11.6,
      h: 0.78,
      fontFace: spec.titleFontPptx,
      fontSize: 28,
      bold: true,
      color: spec.headingHex,
      margin: 0,
      fit: 'shrink',
    });

    const { question, answer } = splitQaBody(content.title, content.body);
    const colW = pngData ? 7.15 : 11.6;

    // Question Box (H.)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: 1.98,
      w: colW,
      h: 1.75,
      rectRadius: 0.14,
      fill: { color: 'EAF4FA' },
      line: { color: '96C6DA', width: 1.4 },
    });
    slide.addText(`H. ${question}`, {
      x: 1.12,
      y: 2.12,
      w: colW - 0.54,
      h: 1.48,
      fontFace: spec.bodyFontPptx,
      fontSize: question.length > 120 ? 19 : 22,
      bold: true,
      color: '1E3A4C',
      valign: 'middle',
      margin: 0.04,
      fit: 'shrink',
    });

    // Answer Box (T.)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: 3.92,
      w: colW,
      h: 2.58,
      rectRadius: 0.14,
      fill: { color: 'EEF6E8' },
      line: { color: '9FB98B', width: 1.4 },
    });
    slide.addText(`T. ${answer}`, {
      x: 1.12,
      y: 4.08,
      w: colW - 0.54,
      h: 2.26,
      fontFace: spec.bodyFontPptx,
      fontSize: answer.length > 180 ? 19 : 22,
      color: '223B1E',
      valign: 'middle',
      margin: 0.04,
      fit: 'shrink',
    });

    if (pngData) {
      slide.addImage({
        data: pngData,
        x: 8.3,
        y: 1.98,
        w: 4.2,
        h: 4.52,
        sizing: { type: 'contain', w: 4.2, h: 4.52 },
        altText: content.title,
      });
    }
    return;
  }

  if (layout === 'illustration') {
    addLayoutBadge(pptx, slide, spec, badgeLabel, 0.85, 0.56);
    slide.addText(content.title, {
      x: 0.85,
      y: 1.04,
      w: 11.6,
      h: 0.78,
      fontFace: spec.titleFontPptx,
      fontSize: 29,
      bold: true,
      color: spec.headingHex,
      margin: 0,
      fit: 'shrink',
    });

    if (pngData) {
      slide.addImage({
        data: pngData,
        x: 0.85,
        y: 1.98,
        w: 6.75,
        h: 4.55,
        sizing: { type: 'contain', w: 6.75, h: 4.55 },
        altText: content.title,
      });
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 7.85,
        y: 1.98,
        w: 4.65,
        h: 4.55,
        rectRadius: 0.16,
        fill: { color: spec.secondarySurfaceHex },
        line: { color: spec.borderHex, width: 1.4 },
      });
      slide.addText(content.body, {
        x: 8.12,
        y: 2.24,
        w: 4.1,
        h: 4.02,
        fontFace: spec.bodyFontPptx,
        fontSize: content.body.length > 180 ? 19 : 22,
        color: spec.bodyHex,
        valign: 'middle',
        margin: 0.05,
        fit: 'shrink',
      });
    } else {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.85,
        y: 1.98,
        w: 11.6,
        h: 4.55,
        rectRadius: 0.16,
        fill: { color: spec.secondarySurfaceHex },
        line: { color: spec.borderHex, width: 1.4 },
      });
      slide.addText(content.body, {
        x: 1.25,
        y: 2.25,
        w: 10.8,
        h: 4.0,
        fontFace: spec.bodyFontPptx,
        fontSize: 26,
        color: spec.bodyHex,
        align: 'center',
        valign: 'middle',
        margin: 0.06,
        fit: 'shrink',
      });
    }
    return;
  }

  if (layout === 'summary') {
    addLayoutBadge(pptx, slide, spec, badgeLabel, 0.85, 0.56);
    slide.addText(content.title, {
      x: 0.85,
      y: 1.04,
      w: 11.6,
      h: 0.8,
      fontFace: spec.titleFontPptx,
      fontSize: 30,
      bold: true,
      color: spec.headingHex,
      margin: 0,
      fit: 'shrink',
    });

    const cardW = pngData ? 7.1 : 11.6;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.85,
      y: 2.02,
      w: cardW,
      h: 4.48,
      rectRadius: 0.18,
      fill: { color: 'FBF2D6' },
      line: { color: 'DFC06B', width: 1.8 },
    });
    slide.addText('QUYẾT TÂM SỐNG ĐẠO MỖI NGÀY', {
      x: 1.18,
      y: 2.28,
      w: cardW - 0.66,
      h: 0.42,
      fontFace: spec.bodyFontPptx,
      fontSize: 12,
      bold: true,
      color: '8A5A19',
      margin: 0,
    });
    slide.addText(content.body, {
      x: 1.18,
      y: 2.78,
      w: cardW - 0.66,
      h: 3.45,
      fontFace: spec.bodyFontPptx,
      fontSize: content.body.length > 200 ? 20 : 24,
      bold: true,
      color: spec.headingHex,
      valign: 'middle',
      margin: 0.05,
      fit: 'shrink',
    });

    if (pngData) {
      slide.addImage({
        data: pngData,
        x: 8.25,
        y: 2.02,
        w: 4.25,
        h: 4.48,
        sizing: { type: 'contain', w: 4.25, h: 4.48 },
        altText: content.title,
      });
    }
    return;
  }

  // Default: 'key-points'
  addLayoutBadge(pptx, slide, spec, badgeLabel, 0.85, 0.56);
  slide.addText(content.title, {
    x: 0.85,
    y: 1.04,
    w: 11.6,
    h: 0.82,
    fontFace: spec.titleFontPptx,
    fontSize: 30,
    bold: true,
    color: spec.headingHex,
    margin: 0,
    fit: 'shrink',
  });

  const points = splitKeyPoints(content.body);
  const boxW = pngData ? 6.95 : 11.6;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.85,
    y: 2.0,
    w: boxW,
    h: 4.5,
    rectRadius: 0.16,
    fill: { color: spec.secondarySurfaceHex },
    line: { color: spec.borderHex, width: 1.4 },
  });

  const formattedBody =
    points.length > 1
      ? points.map((pt, idx) => `${idx + 1}. ${pt}`).join('\n\n')
      : content.body;

  slide.addText(formattedBody, {
    x: 1.15,
    y: 2.24,
    w: boxW - 0.6,
    h: 4.02,
    fontFace: spec.bodyFontPptx,
    fontSize: pngData
      ? content.body.length > 210
        ? 19
        : 23
      : content.body.length > 240
        ? 22
        : 26,
    color: spec.bodyHex,
    valign: 'middle',
    margin: 0.06,
    fit: 'shrink',
    paraSpaceAfter: 10,
  });

  if (pngData) {
    slide.addImage({
      data: pngData,
      x: 8.1,
      y: 2.0,
      w: 4.4,
      h: 4.5,
      sizing: { type: 'contain', w: 4.4, h: 4.5 },
      altText: content.title,
    });
  }
}

function teacherCue(content: LessonSlide, index: number, total: number): string {
  if (content.activityKind) return 'Mời các em suy nghĩ, trao đổi theo cặp rồi chia sẻ trước lớp.';
  const layout = inferSlideLayout(content, index, total);
  const cues: Record<ReturnType<typeof inferSlideLayout>, string> = {
    title: 'Giới thiệu chủ đề và hỏi các em đã biết gì về bài học.',
    scripture: 'Đọc đoạn Lời Chúa chậm, mời các em nhắc lại ý chính.',
    'key-points': 'Giải thích từng ý ngắn và mời các em nêu một ví dụ.',
    qa: 'Đọc câu hỏi trước, để các em trả lời rồi cùng đối chiếu phần Thưa.',
    illustration: 'Mời các em quan sát hình và liên hệ với nội dung bài học.',
    summary: 'Mời các em nói một điều ghi nhớ và một việc sẽ thực hành.',
  };
  return cues[layout];
}

export async function buildPptxBlob(deck: SlideDeck): Promise<Blob> {
  if (!deck.slides.length) {
    throw new Error('Cần tạo đủ slide trước khi xuất PowerPoint.');
  }
  if (!deck.outlineApproved) {
    throw new Error('Cần duyệt dàn ý trước khi xuất PowerPoint.');
  }

  // Lazy-load pptxgenjs on demand to keep initial application bundle lean
  const { default: PptxGenJSRuntime } = await import('pptxgenjs');
  const pptx = new PptxGenJSRuntime();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'Bé Vui Học Giáo Lý';
  pptx.subject = 'Bài trình chiếu giáo lý';
  pptx.title = deck.title;

  const spec = resolveSlideTemplate(deck);

  for (const [index, content] of deck.slides.entries()) {
    if (!content.title.trim() || !content.body.trim()) {
      throw new Error(`Slide ${index + 1} còn thiếu nội dung.`);
    }
    if (content.title.length > 100 || content.body.length > 350) {
      throw new Error(
        `Slide ${index + 1} quá dài. Hãy rút gọn chữ trước khi xuất.`
      );
    }
    const slide = pptx.addSlide();
    addTemplateBackdrop(
      pptx,
      slide,
      spec,
      index + 1,
      deck.slides.length,
      deck.title
    );
    await renderSlideByLayout(
      pptx,
      slide,
      spec,
      content,
      index,
      deck.slides.length
    );
    const notes = [
      `Gợi ý triển khai: ${teacherCue(content, index, deck.slides.length)}`,
      content.speakerNotes?.trim(),
      content.activityAnswer?.trim() && `Gợi ý trả lời: ${content.activityAnswer.trim()}`,
      `Nguồn đối chiếu: ${content.sourceExcerpt}`,
      deck.durationMinutes && `Thời lượng gợi ý: khoảng ${Math.max(1, Math.round(deck.durationMinutes / deck.slides.length))} phút.`,
    ].filter(Boolean).join('\n\n');
    slide.addNotes(notes);
  }

  const result = await pptx.write({ outputType: 'blob', compression: true });
  return result instanceof Blob
    ? result
    : new Blob([result as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
}

export function downloadPptx(blob: Blob, title: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${
    title.replace(/[\\/:*?"<>|]/g, '').trim() || 'Bai_trinh_chieu'
  }.pptx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
