import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { createSlidesHandler } from '../../api/ai/slides';
import { createIllustrationHandler, sanitizeSvgIllustration } from '../../api/ai/illustration';
import { RateLimiter } from '../../api/_lib/security';
import { ApiRequest, ApiResponse } from '../../api/_lib/http';
import { createEmptyLesson } from '@/types/lesson';
import { SlideDeck } from '@/types/slides';
import { buildPptxBlob } from '@/services/pptxService';
import { slideSource } from '@/features/slides/SlidesPage';

function mockResponse() {
  let status = 200; let body: Record<string, unknown> = {};
  const res: ApiResponse = { status(code) { status = code; return res; }, json(value) { body = value as Record<string, unknown>; } };
  return { res, get: () => ({ status, body }) };
}

describe('AI PowerPoint', () => {
  const sourceText = 'Thiên Chúa yêu thương chúng ta và mời gọi chúng ta đáp lại bằng lời cầu nguyện và việc làm tốt mỗi ngày.';
  const lesson = { id: 'lesson-1', title: 'Bài 1', text: sourceText };
  const outline = [1, 2, 3].map((number) => ({ title: `Slide ${number}`, purpose: 'Giúp trẻ hiểu bài', sourceLessonId: lesson.id }));
  const request = (action: 'outline' | 'content'): ApiRequest => ({ method: 'POST', headers: { host: 'localhost', 'x-ai-access-code': 'secret' },
    body: { action, lessons: [lesson], slideCount: 3, style: 'bright', ...(action === 'content' ? { outline } : {}) } });

  it('chỉ nhận slide có bài nguồn và trích đoạn nguồn hợp lệ', async () => {
    const goodSlides = outline.map((entry) => ({ title: entry.title, body: 'Thiên Chúa yêu thương chúng ta.', sourceLessonId: lesson.id, sourceExcerpt: 'Thiên Chúa yêu thương chúng ta' }));
    const handler = createSlidesHandler({ accessCodeOverride: 'secret', rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({ parsedJson: { sufficientContent: true, reason: '', outline: [], slides: goodSlides }, tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' } }) });
    const ok = mockResponse(); await handler(request('content'), ok.res);
    expect(ok.get().status).toBe(200);
    // Chấp nhận đoạn trích nối nhiều dòng hỏi đáp hoặc khác dấu xuống dòng/dấu câu nhẹ từ bài nguồn thật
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
        tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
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
    // Khi tạo 12 slide từ 1 bài học, các slide tổng kết/ôn tập ghép ý từ nhiều dòng trong cùng bài học vẫn đối chiếu được về đoạn nguồn hợp lệ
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
        tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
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
    const bad = createSlidesHandler({ accessCodeOverride: 'secret', rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({ parsedJson: { sufficientContent: true, reason: '', outline: [], slides: goodSlides.map((slide) => ({ ...slide, sourceExcerpt: 'Nội dung không có trong bài' })) }, tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' } }) });
    const invalid = mockResponse(); await bad(request('content'), invalid.res);
    expect(invalid.get().status).toBe(502);
    const unauthorized = mockResponse(); await handler({ ...request('outline'), headers: { host: 'localhost' } }, unauthorized.res);
    expect(unauthorized.get().status).toBe(401);
  });

  it('nguồn slide không chứa ghi chú riêng và PPTX giữ tiếng Việt dạng văn bản sửa được, tỷ lệ 16:9', async () => {
    const catechism = createEmptyLesson(); catechism.number = '21'; catechism.title = 'Tôn kính Danh Chúa';
    catechism.keyPoints = [sourceText]; catechism.notes = 'Ghi chú bí mật';
    expect(slideSource(catechism)).not.toContain(catechism.notes);
    const deck: SlideDeck = { id: 'deck-1', title: 'Bài trình chiếu giáo lý', lessonIds: [catechism.id], sourceVersions: { [catechism.id]: catechism.updatedAt },
      style: 'bright', slideCount: 3, outline, outlineApproved: true, createdAt: '', updatedAt: '',
      slides: [1, 2, 3].map((number) => ({ id: `slide-${number}`, title: `Lời Chúa ${number}`, body: 'Thiên Chúa yêu thương chúng ta.', sourceLessonId: catechism.id, sourceExcerpt: sourceText })) };
    const blob = await buildPptxBlob(deck);
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error); reader.readAsArrayBuffer(blob);
    });
    const zip = await JSZip.loadAsync(bytes);
    const presentation = await zip.file('ppt/presentation.xml')!.async('string');
    const slide = await zip.file('ppt/slides/slide1.xml')!.async('string');
    expect(presentation).toMatch(/cx="12192000" cy="6858000"/);
    expect(slide).toContain('Lời Chúa 1');
    expect(slide).toContain('Thiên Chúa yêu thương chúng ta.');
    expect(slide).toContain('<a:t>');
  });

  it('AI vẽ ảnh SVG lọc bỏ script/text nguy hiểm và trả data URL hợp lệ', async () => {
    const dirty = '<svg viewBox="0 0 640 480" onload="alert(1)"><script>evil()</script><rect width="640" height="480" fill="#EFF6FF"/><text>ABC</text><circle cx="320" cy="240" r="80" fill="#2563EB"/></svg>';
    const clean = sanitizeSvgIllustration(dirty);
    expect(clean).not.toBeNull();
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onload');
    expect(clean).not.toContain('<text');
    expect(clean).toContain('xmlns="http://www.w3.org/2000/svg"');

    const imgHandler = createIllustrationHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          illustrations: [
            {
              id: 'slide-1',
              scene: 'church_reverence',
              palette: 'sky',
              accentSymbol: 'cross',
              altText: 'Minh họa nhà thờ và em bé cúi đầu nghiêm trang',
            },
          ],
        },
        tokenUsage: { promptTokens: 50, completionTokens: 40, totalTokens: 90, model: 'test' },
      }),
    });
    const ok = mockResponse();
    await imgHandler(
      {
        method: 'POST',
        headers: { host: 'localhost', 'x-ai-access-code': 'secret' },
        body: { items: [{ id: 'slide-1', title: 'Tôn kính Danh Chúa', content: 'Lời Chúa Xh 20,7', style: 'bright' }] },
      },
      ok.res
    );
    expect(ok.get().status).toBe(200);
    const list = ok.get().body.illustrations as Array<{ id: string; imageDataUrl: string }>;
    expect(list[0].imageDataUrl).toMatch(/^data:image\/svg\+xml;base64,/);

    // Đảm bảo khi tạo nhiều slide cùng lúc, mọi slide đều nhận ảnh khác nhau ngay cả khi AI chọn trùng scene
    const multiImgHandler = createIllustrationHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: {
          illustrations: [1, 2, 3, 4, 5, 6].map((n) => ({
            id: `s-${n}`,
            scene: 'holy_name_glory',
            palette: 'sky',
            accentSymbol: 'cross',
            altText: `Slide ${n}`,
          })),
        },
        tokenUsage: { promptTokens: 50, completionTokens: 60, totalTokens: 110, model: 'test' },
      }),
    });
    const multiRes = mockResponse();
    await multiImgHandler(
      {
        method: 'POST',
        headers: { host: 'localhost', 'x-ai-access-code': 'secret' },
        body: { items: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `s-${n}`, title: `Slide ${n}` })) },
      },
      multiRes.res
    );
    expect(multiRes.get().status).toBe(200);
    const multiUrls = (multiRes.get().body.illustrations as Array<{ imageDataUrl: string }>).map(
      (i) => i.imageDataUrl
    );
    expect(new Set(multiUrls).size).toBe(6);

    const unauth = mockResponse();
    await imgHandler(
      { method: 'POST', headers: { host: 'localhost' }, body: { items: [{ id: 'slide-1', title: 'Test' }] } },
      unauth.res
    );
    expect(unauth.get().status).toBe(401);
  });
});
