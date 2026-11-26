import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { db } from '@/database/db';
import { createEmptyLesson } from '@/types/lesson';

describe('Điều hướng tạo câu hỏi AI từ bài học', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await db.lessons.clear();
  });

  it('từ trang chủ chọn hai bài đã lưu làm nguồn trước khi gọi AI', async () => {
    const first = createEmptyLesson();
    first.number = '21'; first.title = 'Tôn kính Danh Chúa';
    first.scripture = 'Ngươi không được dùng Danh Đức Chúa cách bất xứng.';
    const second = createEmptyLesson();
    second.number = '22'; second.title = 'Ngày của Chúa';
    second.keyPoints = ['Thánh hóa ngày Chúa nhật bằng việc tham dự Thánh lễ.'];
    await db.lessons.bulkAdd([first, second]);

    const user = userEvent.setup({ delay: null });
    render(<App />);
    await user.click(await screen.findByTestId('open-ai-wizard-btn'));
    expect(await screen.findByRole('heading', { name: 'Thư viện bài học' })).toBeInTheDocument();
    await user.click(await screen.findByRole('checkbox', { name: 'Chọn bài 21' }));
    await user.click(screen.getByRole('checkbox', { name: 'Chọn bài 22' }));
    await user.click(screen.getByRole('button', { name: /Tạo câu hỏi bằng AI \(2\)/i }));
    expect(await screen.findByRole('heading', { name: 'Tạo câu hỏi từ bài học' })).toBeInTheDocument();
    expect(screen.getByText((_, element) => element?.tagName === 'P' && Boolean(element.textContent?.includes('Bài 21: Tôn kính Danh Chúa')) && Boolean(element.textContent?.includes('Bài 22: Ngày của Chúa')))).toBeInTheDocument();
  });
});
