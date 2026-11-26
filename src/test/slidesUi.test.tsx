import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/database/db';
import { SlidesPage, slideSource } from '@/features/slides/SlidesPage';
import { createEmptyLesson } from '@/types/lesson';
import { SlideDeck } from '@/types/slides';

describe('Biên tập PowerPoint', () => {
  it('thêm hoạt động, lưu gợi ý trả lời và ghi chú vào bản nháp', async () => {
    await db.slideDecks.clear();
    await db.lessons.clear();
    const lesson = createEmptyLesson();
    lesson.number = '21';
    lesson.title = 'Cầu nguyện mỗi ngày';
    lesson.keyPoints = ['Thiên Chúa yêu thương chúng ta và mời gọi chúng ta cầu nguyện mỗi ngày.'];
    await db.lessons.put(lesson);
    const source = slideSource(lesson);
    const now = new Date().toISOString();
    const deck: SlideDeck = {
      id: crypto.randomUUID(), title: 'Bài trình chiếu cầu nguyện', lessonIds: [lesson.id],
      sourceVersions: { [lesson.id]: lesson.updatedAt }, style: 'bright', template: 'little-angel',
      slideCount: 3, outline: Array.from({ length: 3 }, (_, index) => ({
        title: `Phần ${index + 1}`, purpose: 'Hiểu bài học', sourceLessonId: lesson.id,
      })), outlineApproved: true,
      slides: Array.from({ length: 3 }, (_, index) => ({
        id: crypto.randomUUID(), title: `Phần ${index + 1}`,
        body: `Ý chính ${index + 1}: Thiên Chúa mời gọi chúng ta cầu nguyện.`,
        sourceLessonId: lesson.id, sourceExcerpt: source.split('\n')[1],
      })), createdAt: now, updatedAt: now,
    };
    await db.slideDecks.put(deck);
    const user = userEvent.setup({ delay: null });
    render(<SlidesPage initialLessons={[]} onBack={() => {}} />);
    await user.click(await screen.findByRole('button', { name: 'Mở' }));
    await user.click(screen.getByRole('button', { name: 'Thảo luận' }));
    expect(screen.getByDisplayValue(/Điều gì trong “Phần 1”/)).toBeInTheDocument();
    await user.type(screen.getByText('Gợi ý trả lời (chỉ hiện trong ghi chú)').closest('label')!.querySelector('textarea')!, 'Lắng nghe bạn và chia sẻ.');
    await user.type(screen.getByText('Ghi chú cho giáo lý viên').closest('label')!.querySelector('textarea')!, 'Cho các em 2 phút.');
    await waitFor(async () => {
      const saved = await db.slideDecks.get(deck.id);
      expect(saved?.slides).toHaveLength(4);
      expect(saved?.slides[1].activityKind).toBe('discussion');
      expect(saved?.slides[1].activityAnswer).toBe('Lắng nghe bạn và chia sẻ.');
      expect(saved?.slides[1].speakerNotes).toBe('Cho các em 2 phút.');
    });
  });
});
