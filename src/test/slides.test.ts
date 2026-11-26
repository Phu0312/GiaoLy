import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { createSlidesHandler } from '../../api/ai/slides';
import {
  createIllustrationHandler,
  sanitizeSvgIllustration,
} from '../../api/ai/illustration';
import {
  CATECHISM_SCENE_CATALOG,
  CatechismSceneId,
  renderCatechismSceneSvg,
} from '../../api/_lib/catechismScenes';
import { RateLimiter } from '../../api/_lib/security';
import { ApiRequest, ApiResponse } from '../../api/_lib/http';
import { createEmptyLesson } from '@/types/lesson';
import { SlideDeck, SlideLayoutId, SlideTemplateId } from '@/types/slides';
import {
  SLIDE_LAYOUT_IDS,
  SLIDE_TEMPLATE_LIST,
  SLIDE_TEMPLATES,
} from '@/features/slides/slideTemplates';
import { buildPptxBlob } from '@/services/pptxService';
import { slideSource } from '@/features/slides/SlidesPage';
import { reviewSlide } from '@/features/slides/slideReview';

function mockResponse() {
  let status = 200;
  let body: Record<string, unknown> = {};
  const res: ApiResponse = {
    status(code) {
      status = code;
      return res;
    },
    json(value) {
      body = value as Record<string, unknown>;
    },
  };
  return { res, get: () => ({ status, body }) };
}

async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

describe('AI PowerPoint (8 mẫu & 6 bố cục)', () => {
  const sourceText =
    'Thiên Chúa yêu thương chúng ta và mời gọi chúng ta đáp lại bằng lời cầu nguyện và việc làm tốt mỗi ngày.';
  const lesson = { id: 'lesson-1', title: 'Bài 1', text: sourceText };
  const outline = [1, 2, 3].map((number) => ({
    title: `Slide ${number}`,
    purpose: 'Giúp trẻ hiểu bài',
    sourceLessonId: lesson.id,
  }));
  const request = (action: 'outline' | 'content'): ApiRequest => ({
    method: 'POST',
    headers: { host: 'localhost', 'x-ai-access-code': 'secret' },
    body: {
      action,
      lessons: [lesson],
      slideCount: 3,
      style: 'bright',
      template: 'little-angel',
      ...(action === 'content' ? { outline } : {}),
    },
  });

  it('chỉ nhận slide có bài nguồn và trích đoạn nguồn hợp lệ (hỗ trợ cả layout tùy chọn)', async () => {
    const goodSlides = outline.map((entry, idx) => ({
      title: entry.title,
      body: 'Thiên Chúa yêu thương chúng ta.',
      layout: (['title', 'key-points', 'summary'] as SlideLayoutId[])[idx],
      sourceLessonId: lesson.id,
      sourceExcerpt: 'Thiên Chúa yêu thương chúng ta',
    }));
    const handler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true,
          reason: '',
          outline: [],
          slides: goodSlides,
        },
        tokenUsage: {
          promptTokens: 1,
          completionTokens: 1,
          totalTokens: 2,
          model: 'test',
        },
      }),
    });
    const ok = mockResponse();
    await handler(request('content'), ok.res);
    expect(ok.get().status).toBe(200);
    expect(
      (ok.get().body.slides as Array<{ layout?: string }>)[0].layout
    ).toBe('title');

    const multiLineLesson = {
      id: 'lesson-1',
      title: 'Bài 21',
      text: '079. H. Việc nhận tên thánh rửa tội, có ý nghĩa gì?\nT. Việc nhận tên thánh rửa tội, có hai ý nghĩa này:\n- Một là được chính thức có tên trong Hội Thánh.\n- Hai là ta có ý xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài',
    };
    const multiLineHandler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true,
          reason: '',
          outline: [],
          slides: outline.map((entry) => ({
            title: entry.title,
            body: 'Ý nghĩa tên thánh khi Rửa Tội.',
            sourceLessonId: multiLineLesson.id,
            sourceExcerpt:
              'Việc nhận tên thánh rửa tội, có hai ý nghĩa: - Một là được chính thức có tên trong Hội Thánh. - Hai là ta có ý xin thánh bổn mạng chuyển cầu và cố gắng noi gương nhân đức của Ngài',
          })),
        },
        tokenUsage: {
          promptTokens: 1,
          completionTokens: 1,
          totalTokens: 2,
          model: 'test',
        },
      }),
    });
    const multiLineRes = mockResponse();
    await multiLineHandler(
      {
        ...request('content'),
        body: {
          action: 'content',
          lessons: [multiLineLesson],
          slideCount: 3,
          style: 'bright',
          outline,
        },
      },
      multiLineRes.res
    );
    expect(multiLineRes.get().status).toBe(200);

    const twelveOutline = Array.from({ length: 12 }, (_, idx) => ({
      title: `Slide ${idx + 1}`,
      purpose: 'Ôn tập và thực hành bài học',
      sourceLessonId: multiLineLesson.id,
    }));
    const twelveHandler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true,
          reason: '',
          outline: [],
          slides: twelveOutline.map((entry, idx) => ({
            title: entry.title,
            body: 'Tôn kính tên thánh rửa tội trong Hội Thánh và xin thánh bổn mạng chuyển cầu.',
            sourceLessonId: multiLineLesson.id,
            sourceExcerpt:
              idx === 11
                ? 'Tổng kết: nhận tên thánh rửa tội trong Hội Thánh và noi gương nhân đức thánh bổn mạng'
                : 'Việc nhận tên thánh rửa tội có ý nghĩa chính thức có tên trong Hội Thánh',
          })),
        },
        tokenUsage: {
          promptTokens: 1,
          completionTokens: 1,
          totalTokens: 2,
          model: 'test',
        },
      }),
    });
    const twelveRes = mockResponse();
    await twelveHandler(
      {
        ...request('content'),
        body: {
          action: 'content',
          lessons: [multiLineLesson],
          slideCount: 12,
          style: 'bright',
          outline: twelveOutline,
        },
      },
      twelveRes.res
    );
    expect(twelveRes.get().status).toBe(200);
    expect((twelveRes.get().body.slides as unknown[]).length).toBe(12);

    const bad = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true,
          reason: '',
          outline: [],
          slides: goodSlides.map((slide) => ({
            ...slide,
            sourceExcerpt: 'Nội dung không có trong bài',
            body: 'Hoàn toàn khác biệt xyz qwerty',
          })),
        },
        tokenUsage: {
          promptTokens: 1,
          completionTokens: 1,
          totalTokens: 2,
          model: 'test',
        },
      }),
    });
    const invalid = mockResponse();
    await bad(request('content'), invalid.res);
    expect(invalid.get().status).toBe(200);
    expect((invalid.get().body.slides as Array<{ body: string }>)[0].body).toBe(sourceText);

    const unauthorized = mockResponse();
    await handler(
      { ...request('outline'), headers: { host: 'localhost' } },
      unauthorized.res
    );
    expect(unauthorized.get().status).toBe(401);
  });

  it('tìm câu nguồn thật khi AI diễn đạt lại đoạn đối chiếu', async () => {
    const handler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true, reason: '', outline: [],
          slides: outline.map((entry) => ({
            title: entry.title,
            body: 'Thiên Chúa yêu thương chúng ta mỗi ngày.',
            sourceLessonId: lesson.id,
            sourceExcerpt: 'Thiên Chúa luôn thương yêu các em và dạy các em cầu nguyện.',
          })),
        },
        tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
      }),
    });
    const response = mockResponse();
    await handler(request('content'), response.res);
    expect(response.get().status).toBe(200);
    expect((response.get().body.slides as Array<{ sourceExcerpt: string }>)[0].sourceExcerpt)
      .toBe(sourceText);
  });

  it('bù đủ 12 slide và lấy mã bài nguồn từ dàn ý khi AI trả thiếu hoặc sai mã', async () => {
    const longOutline = Array.from({ length: 12 }, (_, index) => ({
      title: `Nội dung ${index + 1}`,
      purpose: 'Tìm hiểu bài học',
      sourceLessonId: lesson.id,
    }));
    const handler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          sufficientContent: true, reason: '', outline: [],
          slides: [{
            title: 'Nội dung 1', body: 'Thiên Chúa yêu thương chúng ta.',
            sourceLessonId: 'id-ai-ghi-sai', sourceExcerpt: 'Thiên Chúa yêu thương chúng ta',
          }],
        },
        tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
      }),
    });
    const response = mockResponse();
    await handler({
      ...request('content'),
      body: { action: 'content', lessons: [lesson], slideCount: 12, style: 'bright', outline: longOutline },
    }, response.res);
    expect(response.get().status).toBe(200);
    const slides = response.get().body.slides as Array<{ body: string; sourceLessonId: string; sourceExcerpt: string }>;
    expect(slides).toHaveLength(12);
    expect(slides.every((slide) => slide.sourceLessonId === lesson.id)).toBe(true);
    expect(slides[11].sourceExcerpt).toBe(sourceText);
    expect((slides[11] as typeof slides[number] & { generatedFromSource?: boolean }).generatedFromSource).toBe(true);
  });

  it('tạo lại đúng một slide theo nhóm tuổi và giữ câu nguồn', async () => {
    let prompt = '';
    const handler = createSlidesHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async (options) => {
        prompt = options.messages.map((message) => message.content).join(' ');
        return {
          parsedJson: { sufficientContent: true, reason: '', outline: [], slides: [{
            title: 'Cầu nguyện mỗi ngày', body: 'Chúng ta đáp lại bằng lời cầu nguyện.',
            layout: 'key-points', sourceLessonId: lesson.id,
            sourceExcerpt: 'đáp lại bằng lời cầu nguyện',
          }] },
          tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
        };
      },
    });
    const response = mockResponse();
    await handler({ ...request('content'), body: {
      action: 'repair', lessons: [lesson], slideCount: 3, style: 'bright', outline,
      targetIndex: 1, audienceAge: '11-13', durationMinutes: 45, teachingFocus: 'scripture',
    } }, response.res);
    expect(response.get().status).toBe(200);
    expect((response.get().body.slides as unknown[])).toHaveLength(1);
    expect(prompt).toContain('11-13');
    expect(prompt).toContain('45 phút');
  });

  it('cảnh báo nội dung lặp, câu nguồn sai và chữ dài', () => {
    const first = { id: 'a', title: 'Giới thiệu', body: sourceText, sourceLessonId: lesson.id, sourceExcerpt: sourceText };
    const second = { ...first, id: 'b', title: 'Phần dài '.repeat(10), body: sourceText + ' '.repeat(1) + 'cầu nguyện '.repeat(20), sourceExcerpt: 'không có trong nguồn', generatedFromSource: true };
    const deck: SlideDeck = {
      id: 'review', title: 'Bài học', lessonIds: [lesson.id], sourceVersions: {},
      style: 'bright', slideCount: 2, outline: [], outlineApproved: true,
      slides: [first, second], createdAt: '', updatedAt: '',
    };
    const issues = reviewSlide(second, 1, deck, { [lesson.id]: sourceText }, SLIDE_TEMPLATES['little-angel']);
    expect(issues.map((issue) => issue.code)).toEqual(expect.arrayContaining(['source', 'fallback', 'length', 'title']));
  });

  it('xuất PPTX hợp lệ cho cả 8 mẫu thiết kế và đủ 6 loại bố cục slide ở tỷ lệ 16:9, văn bản tiếng Việt sửa được', async () => {
    const catechism = createEmptyLesson();
    catechism.number = '21';
    catechism.title = 'Tôn kính Danh Chúa';
    catechism.keyPoints = [sourceText];
    catechism.notes = 'Ghi chú bí mật';
    expect(slideSource(catechism)).not.toContain(catechism.notes);

    const sixSlides = SLIDE_LAYOUT_IDS.map((layout, idx) => ({
      id: `slide-${idx + 1}`,
      title: `Bài 21 – Phần ${idx + 1}`,
      body:
        layout === 'qa'
          ? 'H. Điều răn thứ hai dạy chúng ta sự gì?\nT. Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.'
          : 'Thiên Chúa yêu thương chúng ta.\nChúng ta tôn kính Danh Ngài mỗi ngày.',
      layout,
      sourceLessonId: catechism.id,
      sourceExcerpt: sourceText,
      imageDataUrl: '',
      speakerNotes: idx === 0 ? 'Lời dẫn riêng cho giáo lý viên' : '',
      activityKind: idx === 4 ? 'discussion' as const : undefined,
      activityAnswer: idx === 4 ? 'Gợi ý chỉ dành cho giáo lý viên' : '',
    }));

    const templateIds: SlideTemplateId[] = SLIDE_TEMPLATE_LIST.map((template) => template.id);

    for (const templateId of templateIds) {
      const spec = SLIDE_TEMPLATES[templateId];
      const deck: SlideDeck = {
        id: `deck-${templateId}`,
        title: `Bài trình chiếu ${spec.name}`,
        lessonIds: [catechism.id],
        sourceVersions: { [catechism.id]: catechism.updatedAt },
        style: spec.legacyStyle,
        template: templateId,
        slideCount: sixSlides.length,
        outline: sixSlides.map((s) => ({
          title: s.title,
          purpose: 'Mục đích bài học',
          sourceLessonId: catechism.id,
        })),
        outlineApproved: true,
        createdAt: '',
        updatedAt: '',
        slides: sixSlides,
      };

      const blob = await buildPptxBlob(deck);
      const zip = await JSZip.loadAsync(await blobToArrayBuffer(blob));
      const presentation = await zip
        .file('ppt/presentation.xml')!
        .async('string');
      expect(presentation).toMatch(/cx="12192000" cy="6858000"/);

      const slide1Xml = await zip
        .file('ppt/slides/slide1.xml')!
        .async('string');
      const slide4Xml = await zip
        .file('ppt/slides/slide4.xml')!
        .async('string');
      const slide6Xml = await zip
        .file('ppt/slides/slide6.xml')!
        .async('string');

      expect(slide1Xml).toContain('<a:t>');
      expect(slide1Xml).toContain('Bài 21 – Phần 1');
      expect(slide1Xml).toContain(spec.bgHex);
      expect(slide4Xml).toContain('H. Điều răn thứ hai dạy chúng ta sự gì?');
      expect(slide4Xml).toContain(
        'T. Điều răn thứ hai dạy chúng ta tôn kính Danh Thiên Chúa.'
      );
      expect(slide6Xml).toContain('QUYẾT TÂM SỐNG ĐẠO MỖI NGÀY');
      const notesXml = await zip.file('ppt/notesSlides/notesSlide1.xml')!.async('string');
      expect(notesXml).toContain('Nguồn đối chiếu');
      expect(notesXml).toContain('Lời dẫn riêng cho giáo lý viên');
      const activityXml = await zip.file('ppt/slides/slide5.xml')!.async('string');
      const activityNotes = await zip.file('ppt/notesSlides/notesSlide5.xml')!.async('string');
      expect(activityXml).toContain('THẢO LUẬN');
      expect(activityXml).not.toContain('Gợi ý chỉ dành cho giáo lý viên');
      expect(activityNotes).toContain('Gợi ý chỉ dành cho giáo lý viên');
    }
  });

  it('toàn bộ 15 cảnh minh họa 3D clay-style đều qua bộ lọc an toàn SVG và tạo ảnh không trùng nhau', async () => {
    const dirty =
      '<svg viewBox="0 0 640 480" onload="alert(1)"><script>evil()</script><rect width="640" height="480" fill="#EFF6FF"/><text>ABC</text><circle cx="320" cy="240" r="80" fill="#2563EB"/></svg>';
    const clean = sanitizeSvgIllustration(dirty);
    expect(clean).not.toBeNull();
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onload');
    expect(clean).not.toContain('<text');
    expect(clean).toContain('xmlns="http://www.w3.org/2000/svg"');

    const sceneKeys = Object.keys(CATECHISM_SCENE_CATALOG) as CatechismSceneId[];
    expect(sceneKeys.length).toBeGreaterThanOrEqual(15);
    for (const scene of sceneKeys) {
      const rendered = sanitizeSvgIllustration(
        renderCatechismSceneSvg(scene, 'gold', 'star')
      );
      expect(rendered).not.toBeNull();
      expect(rendered).toContain('clayShadow');
    }

    const multiImgHandler = createIllustrationHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          illustrations: [1, 2, 3, 4, 5, 6].map((n) => ({
            id: `s-${n}`,
            scene: 'guardian_angel',
            palette: 'sky',
            accentSymbol: 'star',
            altText: `Slide ${n}`,
          })),
        },
        tokenUsage: {
          promptTokens: 50,
          completionTokens: 60,
          totalTokens: 110,
          model: 'test',
        },
      }),
    });
    const multiRes = mockResponse();
    await multiImgHandler(
      {
        method: 'POST',
        headers: { host: 'localhost', 'x-ai-access-code': 'secret' },
        body: {
          items: [1, 2, 3, 4, 5, 6].map((n) => ({
            id: `s-${n}`,
            title: `Slide ${n}`,
            template: 'little-angel',
          })),
        },
      },
      multiRes.res
    );
    expect(multiRes.get().status).toBe(200);
    const multiUrls = (
      multiRes.get().body.illustrations as Array<{ imageDataUrl: string }>
    ).map((i) => i.imageDataUrl);
    expect(new Set(multiUrls).size).toBe(6);
  });
});
