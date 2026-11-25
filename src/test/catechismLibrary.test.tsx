import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CatechismLibraryPage, prepareLessonPages } from '@/features/catechism-library/CatechismLibraryPage';

const makeLesson = (n: number) => ({ id: `dbtt-${String(n).padStart(2, '0')}`, bookId: 'den-ban-tiec-thanh',
  lessonNumber: n, title: `Tên trích xuất bài ${n}`, slideCount: 1, reviewStatus: 'needs_review',
  sourceFile: `bai-${n}.pptx`, slides: [{ number: 1, blocks: [{ id: 's1-b1', text: `Thiên Chúa yêu thương bài ${n}.` }], notes: [], status: 'extracted' }] });

describe('Thư viện PowerPoint', () => {
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it('giữ nguồn bài và slide khi chuẩn bị văn bản cho Groq', () => {
    const pages = prepareLessonPages([makeLesson(1), makeLesson(5)]);
    expect(pages.map(p => p.pageNumber)).toEqual([1, 2]);
    expect(pages[1].blocks[0].id).toBe('l5-s1');
    expect(pages[1].blocks[0].text).toContain('Thiên Chúa yêu thương bài 5');
  });

  it('chọn đúng bài 1–5 từ danh sách thật và mở nội dung slide', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      const lessonId = new URL(url, 'http://localhost').searchParams.get('lesson');
      const data = lessonId ? makeLesson(Number(lessonId.slice(-2))) : { lessons: Array.from({ length: 6 }, (_, i) => makeLesson(i + 1)) };
      return { ok: true, json: async () => data };
    }));
    render(<CatechismLibraryPage onBack={vi.fn()} onSaveQuiz={vi.fn()} onSaveAndPlay={vi.fn()} />);
    await screen.findByText('Đến Bàn Tiệc Thánh · 6 bài đã trích xuất');
    fireEvent.click(screen.getByRole('button', { name: 'Chọn bài 1–5' }));
    expect(screen.getByRole('button', { name: 'Xem nội dung 5 bài' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Xem nội dung 5 bài' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Slide 1' })).toBeInTheDocument());
    expect(screen.getByDisplayValue('Thiên Chúa yêu thương bài 1.')).toBeInTheDocument();
  });
});
