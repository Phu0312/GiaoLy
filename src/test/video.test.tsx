import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createVideoScriptHandler } from '../../api/ai/video-script';
import { createNarrationHandler } from '../../api/ai/narration';
import { RateLimiter } from '../../api/_lib/security';
import { ApiRequest, ApiResponse } from '../../api/_lib/http';
import { createEmptyLesson } from '@/types/lesson';
import { VideoDraft } from '@/types/video';
import { db } from '@/database/db';
import { VideoLessonPage } from '@/features/video/VideoLessonPage';
import { estimatedSceneSeconds, videoFilename } from '@/services/videoService';

function response() {
  let status = 200;
  let body: Record<string, unknown> = {};
  const res: ApiResponse = { status(code) { status = code; return res; }, json(value) { body = value as Record<string, unknown>; } };
  return { res, get: () => ({ status, body }) };
}

const source = 'Thiên Chúa yêu thương chúng ta và mời gọi chúng ta cầu nguyện mỗi ngày. Chúng ta đáp lại bằng việc tốt với mọi người.';
const req: ApiRequest = { method: 'POST', headers: { host: 'localhost', 'x-ai-access-code': 'secret' }, body: { lesson: { id: 'bai-21', title: 'Cầu nguyện mỗi ngày', text: source }, sceneCount: 3, style: 'bright' } };

describe('Video bài học', () => {
  it('AI viết cảnh có câu nguồn thật và đánh dấu cảnh cần giáo lý viên xem lại', async () => {
    const handler = createVideoScriptHandler({
      accessCodeOverride: 'secret',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      callGroq: async () => ({
        parsedJson: { scenes: [{ title: 'Mở đầu', narration: 'Thiên Chúa luôn yêu thương các em.', caption: 'Thiên Chúa yêu thương', visualPrompt: 'Thiếu nhi cầu nguyện', sourceExcerpt: 'Thiên Chúa yêu thương chúng ta' },
          { title: 'Sai nguồn', narration: 'Một chuyện AI tự bịa ra.', caption: 'Chuyện bịa', visualPrompt: 'Nhân vật không có thật', sourceExcerpt: 'Một câu không thuộc bài' }] },
        tokenUsage: { promptTokens: 1, completionTokens: 1, totalTokens: 2, model: 'test' },
      }),
    });
    const result = response();
    await handler(req, result.res);
    expect(result.get().status).toBe(200);
    const scenes = result.get().body.scenes as Array<{ needsReview: boolean; narration: string; sourceExcerpt: string }>;
    expect(scenes).toHaveLength(3);
    expect(scenes[0].needsReview).toBe(false);
    expect(scenes[1].needsReview).toBe(true);
    expect(source).toContain(scenes[1].sourceExcerpt);
    expect(scenes[1].narration).not.toContain('bịa');
  });

  it('giọng đọc trả âm thanh và không đưa thẻ XML từ lời kể vào yêu cầu', async () => {
    let sentBody = '';
    const handler = createNarrationHandler({
      accessCodeOverride: 'secret', key: 'key', region: 'southeastasia',
      rateLimiter: new RateLimiter({ perMinute: 100, perHour: 100, perDay: 100 }),
      fetchImpl: async (_url, init) => {
        sentBody = String(init?.body);
        return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
      },
    });
    const result = response();
    await handler({ method: 'POST', headers: req.headers, body: { text: 'Chúa yêu <em>chúng ta</em> & mọi người.', voice: 'vi-VN-HoaiMyNeural' } }, result.res);
    expect(result.get().status).toBe(200);
    expect(result.get().body.audioDataUrl).toBe('data:audio/mpeg;base64,AQID');
    expect(sentBody).toContain('&lt;em&gt;');
    expect(sentBody).toContain('&amp;');
  });

  it('duyệt cảnh và lưu bản nháp video trong trình duyệt', async () => {
    await db.kvStore.delete('video-draft:lesson-video-test');
    const lesson = createEmptyLesson();
    lesson.id = 'lesson-video-test'; lesson.number = '21'; lesson.title = 'Cầu nguyện mỗi ngày';
    lesson.keyPoints = [source];
    const draft: VideoDraft = {
      lessonId: lesson.id, lessonVersion: lesson.updatedAt, title: 'Video bài học',
      voice: 'vi-VN-HoaiMyNeural', style: 'bright', updatedAt: lesson.updatedAt,
      scenes: [{ id: 'scene-1', title: 'Mở đầu', narration: source, caption: 'Cầu nguyện mỗi ngày', visualPrompt: 'Thiếu nhi cầu nguyện', sourceExcerpt: source, durationSec: 10, approved: false }],
    };
    await db.kvStore.put({ key: `video-draft:${lesson.id}`, value: draft, updatedAt: lesson.updatedAt });
    const user = userEvent.setup({ delay: null });
    render(<VideoLessonPage lesson={lesson} onBack={() => {}} />);
    await user.click(await screen.findByRole('button', { name: /Đã kiểm tra và duyệt cảnh này/ }));
    expect(screen.getByRole('button', { name: 'Xuất video bài học' })).toBeEnabled();
    await waitFor(async () => expect((await db.kvStore.get(`video-draft:${lesson.id}`))?.value).toMatchObject({ scenes: [{ approved: true }] }), { timeout: 3000 });
  });

  it('giới hạn thời lượng cảnh và tạo tên tệp an toàn', () => {
    const scene = { id: '1', title: 'T', narration: 'N', caption: 'C', visualPrompt: 'V', sourceExcerpt: 'S', durationSec: 8 };
    expect(estimatedSceneSeconds(scene, 12)).toBe(13);
    expect(videoFilename('Bài 21: Cầu nguyện?', 'webm')).toBe('Bài 21 Cầu nguyện.webm');
  });
});
